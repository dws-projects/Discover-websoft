import { useEffect, useState } from "react";
import { services as defaultServices } from "../data/services";
import { fetchShopConfig } from "../api/content";
import { applyShopConfig } from "../data/pricing";

export default function useManagedServices() {
  const [services, setServices] = useState(defaultServices);

  useEffect(() => {
    let active = true;
    fetchShopConfig()
      .then((config) => {
        if (active) setServices(applyShopConfig(defaultServices, config));
      })
      .catch(() => {
        if (active) setServices(defaultServices);
      });
    return () => { active = false; };
  }, []);

  return services;
}
