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
