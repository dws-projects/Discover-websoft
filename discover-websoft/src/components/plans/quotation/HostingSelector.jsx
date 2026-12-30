import {
  ECOMMERCE_HOSTING_PLANS,
  WEBSITE_HOSTING_DURATIONS,
  getEcommerceHostingPlan,
  getEcommerceHostingPrice,
  getWebsiteHostingPrice,
  resolveAddonPricing,
} from "../../../data/domainPricing";
import { useAddonPricing } from "../../../hooks/useManagedServices";
import CustomSelect from "./CustomSelect";

export default function HostingSelector({
  mode = "website",
  hostingYears = 1,
  ecommerceHostingPlan = "plan-1",
  onChangeYears,
  onChangePlan,
}) {
  const addonPricing = useAddonPricing();
  const pricing = resolveAddonPricing(addonPricing);
  const yr = Number(hostingYears ?? 1);

  if (mode === "ecommerce") {
    const activePlan = getEcommerceHostingPlan(ecommerceHostingPlan);
    const planPrices = pricing.ecommerceHosting[activePlan.id] || activePlan.prices;
    const selectedPrice = getEcommerceHostingPrice(activePlan.id, yr, addonPricing);

    const planOptions = ECOMMERCE_HOSTING_PLANS.map((plan) => ({
      value: plan.id,
      label: `${plan.name} [${plan.limitLabel}]`,
    }));

    const yearOptions = [
      { value: 0, label: "Not Needed — ₹0" },
      ...[1, 2, 3, 4].map((years) => ({
        value: years,
        label: `Year ${years} — ₹${Number(planPrices[years] ?? activePlan.prices[years]).toLocaleString()}`,
      })),
    ];

    return (
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          {yr !== 0 && (
            <CustomSelect
              ariaLabel="Select e-commerce hosting plan"
              value={activePlan.id}
              options={planOptions}
              onChange={(val) => onChangePlan?.(val)}
              className="min-w-[200px] flex-1 sm:max-w-[235px]"
            />
          )}

          <CustomSelect
            ariaLabel="Select hosting duration"
            value={yr}
            options={yearOptions}
            onChange={(val) => onChangeYears?.(Number(val))}
            className="min-w-[180px] flex-1 sm:max-w-[220px]"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[15px] font-bold text-[#202020]">
            {yr === 0 ? "Not Needed (₹0)" : `₹${selectedPrice.toLocaleString()}/-`}
          </span>
        </div>
      </div>
    );
  }

  const selectedPrice = getWebsiteHostingPrice(yr, addonPricing);
  const websiteOptions = [
    { value: 0, label: "Not Needed — ₹0" },
    ...WEBSITE_HOSTING_DURATIONS.map((option) => ({
      value: option.years,
      label: `${option.label} — ₹${Number(pricing.websiteHosting[option.years] ?? option.price).toLocaleString()}`,
    })),
  ];

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <CustomSelect
        ariaLabel="Select hosting duration"
        value={yr}
        options={websiteOptions}
        onChange={(val) => onChangeYears?.(Number(val))}
        className="min-w-[210px] flex-1 sm:max-w-[300px]"
      />

      <div className="flex items-center gap-2">
        <span className="text-[15px] font-bold text-[#202020]">
          {yr === 0 ? "Not Needed (₹0)" : `₹${selectedPrice.toLocaleString()}/-`}
        </span>
      </div>
    </div>
  );
}
