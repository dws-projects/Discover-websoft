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
    priceUnit: edit.priceUnit !== undefined ? edit.priceUnit : plan.priceUnit,
    description: edit.description !== undefined ? edit.description : plan.description,
    image: edit.image || plan.image,
    deliverables: Array.isArray(edit.deliverables) ? edit.deliverables : plan.deliverables,
    readMore: Array.isArray(edit.readMore) ? edit.readMore : plan.readMore,
    features: Array.isArray(edit.features) ? edit.features : plan.features,
    quotation: nextQuotation,
    hidden: Boolean(edit.hidden),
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
        ? edit.addedPlans.map((p) => ({
            ...p,
            price: Number(p.price) || 0,
            features: Array.isArray(p.features) ? p.features : [],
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
        hidden: Boolean(edit.hidden),
        plans: service.plans || addedPlans.length ? allPlans : undefined,
        subServices: mergedSubServices,
      };
    })
    .filter((s) => includeHidden || !s.hidden);

  const normalizedCustom = customServices
    .filter((s) => s && s.slug && (includeHidden || !s.hidden))
    .map((s, idx) => ({
      id: `custom-${s.slug}-${idx}`,
      slug: s.slug,
      title: s.title || s.slug,
      category: s.category || "Website Designing",
      price: Number(s.price) || 0,
      priceUnit: s.priceUnit || "",
      description: s.description || "",
      pageTitle: s.pageTitle || s.title || s.slug,
      pageDescription: s.pageDescription || s.description || "",
      image: s.image || withPrices[0]?.image || "",
      quotationType: "website",
      hidden: Boolean(s.hidden),
      plans: Array.isArray(s.plans)
        ? s.plans
            .filter((p) => includeHidden || !p.hidden)
            .map((p) => ({
              ...p,
              price: Number(p.price) || 0,
              features: Array.isArray(p.features) ? p.features : [],
            }))
        : [],
    }));

  return [...mergedBase, ...normalizedCustom];
}
