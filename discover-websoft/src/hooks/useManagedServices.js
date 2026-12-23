import { useEffect, useState } from "react";
import { services as defaultServices } from "../data/services";
import { fetchShopPriceOverrides } from "../api/content";
import { applyPricingOverrides } from "../data/pricing";

export default function useManagedServices() {
  const [services, setServices] = useState(defaultServices);

  useEffect(() => {
    let active = true;
    fetchShopPriceOverrides()
      .then((overrides) => {
        if (active) setServices(applyPricingOverrides(defaultServices, overrides));
      })
      .catch(() => {
        if (active) setServices(defaultServices);
      });
    return () => { active = false; };
  }, []);

  return services;
}
