export function servicePriceKey(service) {
  return service.slug;
}

export function subServicePriceKey(service, subService) {
  return `${service.slug}/${subService.slug}`;
}

export function planPriceKey(service, plan, subService = null) {
  return subService
    ? `${service.slug}/${subService.slug}::${plan.slug}`
    : `${service.slug}::${plan.slug}`;
}

export function pricingEntriesForService(service) {
  const entries = [{ key: servicePriceKey(service), label: service.title, kind: "Starting price", price: service.price, priceUnit: service.priceUnit || "" }];
  (service.plans || []).forEach((plan) => entries.push({
    key: planPriceKey(service, plan),
    label: plan.name || plan.title || plan.slug,
    kind: "Plan",
    price: plan.price,
    priceUnit: plan.priceUnit || "",
  }));
  (service.subServices || []).forEach((subService) => {
    if (Number.isFinite(Number(subService.price))) {
      entries.push({
        key: subServicePriceKey(service, subService),
        label: subService.title,
        kind: "Sub-service starting price",
        price: subService.price,
        priceUnit: subService.priceUnit || "",
      });
    }
    (subService.plans || []).forEach((plan) => entries.push({
      key: planPriceKey(service, plan, subService),
      label: `${subService.title} — ${plan.name || plan.title || plan.slug}`,
      kind: "Sub-service plan",
      price: plan.price,
      priceUnit: plan.priceUnit || subService.priceUnit || "",
    }));
  });
  return entries.filter((entry) => entry.price !== null && entry.price !== undefined && Number.isFinite(Number(entry.price)));
}

export function initialPricingValues(services) {
  return Object.fromEntries(services.flatMap((service) =>
    pricingEntriesForService(service).map((entry) => [entry.key, Number(entry.price)])
  ));
}

export function applyPricingOverrides(services, overrides = {}) {
  return services.map((service) => ({
    ...service,
    price: overrides[servicePriceKey(service)] ?? service.price,
    plans: service.plans?.map((plan) => ({
      ...plan,
      price: overrides[planPriceKey(service, plan)] ?? plan.price,
    })),
    subServices: service.subServices?.map((subService) => ({
      ...subService,
      price: overrides[subServicePriceKey(service, subService)] ?? subService.price,
      plans: subService.plans?.map((plan) => ({
        ...plan,
        price: overrides[planPriceKey(service, plan, subService)] ?? plan.price,
      })),
    })),
  }));
}

export function computeDiscount(subtotal, discountRule) {
  if (!discountRule || !Number(discountRule.discountValue) || subtotal <= 0) {
    return 0;
  }
  const min = Number(discountRule.minAmount) || 0;
  if (subtotal < min) return 0;
  if (discountRule.discountType === "flat") {
    return Math.min(subtotal, Number(discountRule.discountValue));
  }
  return Math.round((subtotal * Number(discountRule.discountValue)) / 100);
}

function mergePlanEdits(plan, edit) {
  if (!edit) return plan;
  const nextQuotation = plan.quotation
    ? {
        ...plan.quotation,
        values: edit.quotationValues
          ? { ...(plan.quotation.values || {}), ...edit.quotationValues }
          : plan.quotation.values,
        extraPagePrice:
          edit.extraPagePrice !== undefined && edit.extraPagePrice !== ""
            ? Number(edit.extraPagePrice)
            : plan.quotation.extraPagePrice,
        perProductPrice:
          edit.perProductPrice !== undefined && edit.perProductPrice !== ""
            ? Number(edit.perProductPrice)
            : plan.quotation.perProductPrice,
        mockupPrice:
          edit.mockupPrice !== undefined && edit.mockupPrice !== ""
            ? Number(edit.mockupPrice)
            : plan.quotation.mockupPrice,
      }
    : plan.quotation;

  return {
    ...plan,
    tag: edit.tag !== undefined && edit.tag !== "" ? edit.tag : plan.tag,
    name: edit.name || plan.name,
    title: edit.name || plan.title,
    price: edit.price !== undefined && edit.price !== "" ? Number(edit.price) : plan.price,
    originalPrice:
      edit.originalPrice !== undefined && edit.originalPrice !== ""
        ? Number(edit.originalPrice)
        : plan.originalPrice,
    priceUnit: edit.priceUnit !== undefined ? edit.priceUnit : plan.priceUnit,
    description: edit.description !== undefined ? edit.description : plan.description,
    image: edit.image || plan.image,
    imageTitle: edit.imageTitle !== undefined ? edit.imageTitle : plan.imageTitle,
    imageAlt: edit.imageAlt !== undefined ? edit.imageAlt : plan.imageAlt,
    deliverables: Array.isArray(edit.deliverables) ? edit.deliverables : plan.deliverables,
    readMore: Array.isArray(edit.readMore) ? edit.readMore : plan.readMore,
    features: Array.isArray(edit.features) ? edit.features : plan.features,
    quotation: nextQuotation,
    hidden: Boolean(edit.hidden),
  };
}

function normalizeCustomSubService(sub, fallbackImage) {
  const plans = Array.isArray(sub.plans)
    ? sub.plans
        .filter((p) => !p.hidden)
        .map((p, idx) => ({
          id: p.id || idx + 1,
          slug: p.slug || `plan-${idx + 1}`,
          name: p.name || "Standard Plan",
          subtitle: p.subtitle || p.name || "Standard Plan",
          tag: p.tag || "STANDARD",
          price: Number(p.price) || 0,
          originalPrice: p.originalPrice !== undefined && p.originalPrice !== "" ? Number(p.originalPrice) : undefined,
          description: p.description || "",
          image: p.image || sub.image || fallbackImage || "",
          imageTitle: p.imageTitle || p.name || "",
          imageAlt: p.imageAlt || p.name || "",
          deliverables: Array.isArray(p.deliverables) ? p.deliverables : [],
          quotation: p.quotation || {
            extraPagePrice: 0,
            values: p.quotationValues || {},
          },
        }))
    : [];

  return {
    id: sub.id || sub.slug,
    slug: sub.slug,
    title: sub.title || sub.slug,
    description: sub.description || "",
    price: Number(sub.price) || 0,
    image: sub.image || fallbackImage || "",
    imageTitle: sub.imageTitle || sub.title || "",
    imageAlt: sub.imageAlt || sub.title || "",
    quotationType: sub.enableCustomTable ? "website" : sub.quotationType || undefined,
    quotationStructure: Array.isArray(sub.quotationStructure) ? sub.quotationStructure : undefined,
    discountRule: sub.discountRule || undefined,
    plans,
  };
}

export function applyShopConfig(services, config = {}, { includeHidden = false } = {}) {
  const prices = config.prices || {};
  const serviceEdits = config.serviceEdits || {};
  const customServices = Array.isArray(config.customServices) ? config.customServices : [];

  const withPrices = applyPricingOverrides(services, prices);

  const mergedBase = withPrices
    .map((service) => {
      const edit = serviceEdits[service.slug] || {};
      const planEdits = edit.plans || {};

      const basePlans = (service.plans || []).map((plan) =>
        mergePlanEdits(plan, planEdits[planPriceKey(service, plan)])
      );
      const addedPlans = Array.isArray(edit.addedPlans)
        ? edit.addedPlans.map((p, idx) => ({
            ...p,
            id: p.id || `added-${idx + 1}`,
            subtitle: p.subtitle || p.name,
            tag: p.tag || "CUSTOM",
            image: p.image || service.image,
            price: Number(p.price) || 0,
          originalPrice: p.originalPrice !== undefined && p.originalPrice !== "" ? Number(p.originalPrice) : undefined,
            deliverables: Array.isArray(p.deliverables) && p.deliverables.length
              ? p.deliverables
              : Array.isArray(p.features)
              ? p.features
              : [],
            features: Array.isArray(p.features) ? p.features : [],
            quotation: p.quotation || { extraPagePrice: 0, values: {} },
          }))
        : [];
      const allPlans = [...basePlans, ...addedPlans].filter((p) => includeHidden || !p.hidden);

      const mergedSubServices = service.subServices?.map((subService) => {
        const subKey = subServicePriceKey(service, subService);
        const subEdit = edit.subServices?.[subKey] || {};
        const subPlans = (subService.plans || [])
          .map((plan) => mergePlanEdits(plan, planEdits[planPriceKey(service, plan, subService)]))
          .filter((p) => includeHidden || !p.hidden);
        return {
          ...subService,
          title: subEdit.title || subService.title,
          description: subEdit.description !== undefined ? subEdit.description : subService.description,
          price: subEdit.price !== undefined && subEdit.price !== "" ? Number(subEdit.price) : subService.price,
          image: subEdit.image || subService.image,
          imageTitle: subEdit.imageTitle !== undefined ? subEdit.imageTitle : subService.imageTitle,
          imageAlt: subEdit.imageAlt !== undefined ? subEdit.imageAlt : subService.imageAlt,
          discountRule: subEdit.discountRule || subService.discountRule,
          quotationType: subEdit.enableCustomTable ? "website" : subService.quotationType,
          quotationStructure: Array.isArray(subEdit.quotationStructure) && subEdit.quotationStructure.length
            ? subEdit.quotationStructure
            : subService.quotationStructure,
          plans: subPlans,
        };
      });

      return {
        ...service,
        title: edit.title || service.title,
        category: edit.category || service.category,
        description: edit.description !== undefined ? edit.description : service.description,
        pageTitle: edit.pageTitle || service.pageTitle,
        pageDescription: edit.pageDescription !== undefined ? edit.pageDescription : service.pageDescription,
        price: edit.price !== undefined && edit.price !== "" ? Number(edit.price) : service.price,
        priceUnit: edit.priceUnit !== undefined ? edit.priceUnit : service.priceUnit,
        image: edit.image || service.image,
        imageTitle: edit.imageTitle !== undefined ? edit.imageTitle : service.imageTitle,
        imageAlt: edit.imageAlt !== undefined ? edit.imageAlt : service.imageAlt,
        discountRule: edit.discountRule || service.discountRule,
        hidden: Boolean(edit.hidden),
        plans: service.plans || addedPlans.length ? allPlans : undefined,
        subServices: mergedSubServices,
      };
    })
    .filter((s) => includeHidden || !s.hidden);

  const normalizedCustom = customServices
    .filter((s) => s && s.slug && (includeHidden || !s.hidden))
    .map((s, idx) => {
      const fallbackImg = withPrices[0]?.image || "";
      const subs = Array.isArray(s.subServices) && s.subServices.length
        ? s.subServices.map((sub) => normalizeCustomSubService(sub, s.image || fallbackImg))
        : undefined;
      return {
        id: `custom-${s.slug}-${idx}`,
        slug: s.slug,
        title: s.title || s.slug,
        category: s.category || "Website Designing",
        price: Number(s.price) || 0,
        priceUnit: s.priceUnit || "",
        description: s.description || "",
        pageTitle: s.pageTitle || s.title || s.slug,
        pageDescription: s.pageDescription || s.description || "",
        image: s.image || fallbackImg,
        imageTitle: s.imageTitle || s.title || "",
        imageAlt: s.imageAlt || s.title || "",
        quotationType: subs ? undefined : s.enableCustomTable ? "website" : "website",
        quotationStructure: Array.isArray(s.quotationStructure) ? s.quotationStructure : undefined,
        discountRule: s.discountRule || undefined,
        hidden: Boolean(s.hidden),
        subServices: subs,
        plans: Array.isArray(s.plans)
          ? s.plans
              .filter((p) => includeHidden || !p.hidden)
              .map((p, pIdx) => ({
                id: p.id || pIdx + 1,
                ...p,
                subtitle: p.subtitle || p.name,
                tag: p.tag || "STANDARD",
                image: p.image || s.image || fallbackImg,
                imageTitle: p.imageTitle || p.name || "",
                imageAlt: p.imageAlt || p.name || "",
                price: Number(p.price) || 0,
          originalPrice: p.originalPrice !== undefined && p.originalPrice !== "" ? Number(p.originalPrice) : undefined,
                deliverables: Array.isArray(p.deliverables) ? p.deliverables : Array.isArray(p.features) ? p.features : [],
                features: Array.isArray(p.features) ? p.features : [],
              }))
          : [],
      };
    });

  return [...mergedBase, ...normalizedCustom];
}
