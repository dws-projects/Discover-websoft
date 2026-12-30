import {
  ECOMMERCE_HOSTING_PLANS,
  WEBSITE_HOSTING_DURATIONS,
  getEcommerceHostingPlan,
  getEcommerceHostingPrice,
  getWebsiteHostingPrice,
} from "../../../data/domainPricing";
import { useGstMode } from "../../../hooks/useManagedServices";
import CustomSelect from "./CustomSelect";

export default function HostingSelector({
  mode = "website",
  hostingYears = 1,
  ecommerceHostingPlan = "plan-1",
  onChangeYears,
  onChangePlan,
}) {
  const gstMode = useGstMode();
  const gstSuffix = gstMode === "inclusive" ? "Incl. GST" : "+ GST";

  if (mode === "ecommerce") {
    const activePlan = getEcommerceHostingPlan(ecommerceHostingPlan);
    const selectedPrice = getEcommerceHostingPrice(activePlan.id, hostingYears);

    const planOptions = ECOMMERCE_HOSTING_PLANS.map((plan) => ({
      value: plan.id,
      label: `${plan.name} [${plan.limitLabel}]`,
    }));

    const yearOptions = [1, 2, 3, 4].map((years) => ({
      value: years,
      label: `Year ${years} — ₹${activePlan.prices[years].toLocaleString()} (${gstSuffix})`,
    }));

    return (
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <CustomSelect
            ariaLabel="Select e-commerce hosting plan"
            value={activePlan.id}
            options={planOptions}
            onChange={(val) => onChangePlan?.(val)}
            className="min-w-[200px] flex-1 sm:max-w-[235px]"
          />

          <CustomSelect
            ariaLabel="Select hosting duration"
            value={Number(hostingYears || 1)}
            options={yearOptions}
            onChange={(val) => onChangeYears?.(Number(val))}
            className="min-w-[180px] flex-1 sm:max-w-[220px]"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[15px] font-bold text-[#202020]">
            ₹{selectedPrice.toLocaleString()}/-
          </span>
          <span className="rounded-full bg-[#FFE3A6] px-2.5 py-0.5 text-[10px] font-bold text-[#754A08]">
            {gstSuffix}
          </span>
        </div>
      </div>
    );
  }

  const selectedPrice = getWebsiteHostingPrice(hostingYears);
  const websiteOptions = WEBSITE_HOSTING_DURATIONS.map((option) => ({
    value: option.years,
    label: `${option.label} — ₹${option.price.toLocaleString()} (${gstSuffix})`,
  }));

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <CustomSelect
        ariaLabel="Select hosting duration"
        value={Number(hostingYears || 1)}
        options={websiteOptions}
        onChange={(val) => onChangeYears?.(Number(val))}
        className="min-w-[210px] flex-1 sm:max-w-[300px]"
      />

      <div className="flex items-center gap-2">
        <span className="text-[15px] font-bold text-[#202020]">
          ₹{selectedPrice.toLocaleString()}/-
        </span>
        <span className="rounded-full bg-[#FFE3A6] px-2.5 py-0.5 text-[10px] font-bold text-[#754A08]">
          {gstSuffix}
        </span>
      </div>
    </div>
  );
}
