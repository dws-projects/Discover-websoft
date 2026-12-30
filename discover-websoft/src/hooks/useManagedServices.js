import { useEffect, useState } from "react";
import { services as defaultServices } from "../data/services";
import { fetchShopConfig } from "../api/content";
import { applyShopConfig } from "../data/pricing";

const STORAGE_KEY = "dws_shop_config_v1";
let memoryConfig = null;

function readCachedConfig() {
  if (memoryConfig) return memoryConfig;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      memoryConfig = JSON.parse(raw);
      return memoryConfig;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function writeCachedShopConfig(config) {
  memoryConfig = config;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors (e.g. large base64 images)
  }
  window.dispatchEvent(new Event("dws-shop-config-updated"));
}

export function useAddonPricing() {
  const [addonPricing, setAddonPricing] = useState(
    () => readCachedConfig()?.serviceEdits?._addonPricing || null
  );

  useEffect(() => {
    const sync = () => {
      setAddonPricing(readCachedConfig()?.serviceEdits?._addonPricing || null);
    };
    window.addEventListener("dws-shop-config-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("dws-shop-config-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return addonPricing;
}

export function useGstMode() {
  const [gstMode, setGstMode] = useState(
    () => readCachedConfig()?.serviceEdits?._gstMode || "exclusive"
  );

  useEffect(() => {
    const sync = () => {
      setGstMode(readCachedConfig()?.serviceEdits?._gstMode || "exclusive");
    };
    window.addEventListener("dws-shop-config-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("dws-shop-config-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return gstMode;
}

export default function useManagedServices() {
  const [services, setServices] = useState(() => {
    const cached = readCachedConfig();
    return cached ? applyShopConfig(defaultServices, cached) : defaultServices;
  });

  useEffect(() => {
    let active = true;

    const syncFromServer = () => {
      fetchShopConfig()
        .then((config) => {
          if (!active) return;
          memoryConfig = config;
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
          } catch {
            // Ignore storage quota errors
          }
          setServices(applyShopConfig(defaultServices, config));
        })
        .catch(() => {
          if (active && !memoryConfig) setServices(defaultServices);
        });
    };

    const handleLocalUpdate = () => {
      const cached = readCachedConfig();
      if (active && cached) {
        setServices(applyShopConfig(defaultServices, cached));
      }
    };

    syncFromServer();
    window.addEventListener("dws-shop-config-updated", handleLocalUpdate);
    return () => {
      active = false;
      window.removeEventListener("dws-shop-config-updated", handleLocalUpdate);
    };
  }, []);

  return services;
}
