import {
  ECOMMERCE_HOSTING_PLANS,
  WEBSITE_HOSTING_DURATIONS,
  getEcommerceHostingPlan,
  getEcommerceHostingPrice,
  getWebsiteHostingPrice,
} from "../../../data/domainPricing";
import { useGstMode } from "../../../hooks/useManagedServices";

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

    return (
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <select
            aria-label="Select e-commerce hosting plan"
            value={activePlan.id}
            onChange={(e) => onChangePlan?.(e.target.value)}
            className="h-10 min-w-[200px] flex-1 rounded-xl border border-[#D8B979] bg-[#FFF8E8] px-3 text-[13px] font-semibold text-[#202020] outline-none transition focus:border-[#202020] sm:max-w-[230px]"
          >
            {ECOMMERCE_HOSTING_PLANS.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} [{plan.limitLabel}]
              </option>
            ))}
          </select>

          <select
            aria-label="Select hosting duration"
            value={Number(hostingYears || 1)}
            onChange={(e) => onChangeYears?.(Number(e.target.value))}
            className="h-10 min-w-[175px] flex-1 rounded-xl border border-[#D8B979] bg-[#FFF8E8] px-3 text-[13px] font-semibold text-[#202020] outline-none transition focus:border-[#202020] sm:max-w-[210px]"
          >
            {[1, 2, 3, 4].map((years) => (
              <option key={years} value={years}>
                Year {years} — ₹{activePlan.prices[years].toLocaleString()} ({gstSuffix})
              </option>
            ))}
          </select>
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

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <select
        aria-label="Select hosting duration"
        value={Number(hostingYears || 1)}
        onChange={(e) => onChangeYears?.(Number(e.target.value))}
        className="h-10 min-w-[210px] flex-1 rounded-xl border border-[#D8B979] bg-[#FFF8E8] px-3.5 text-[13px] font-semibold text-[#202020] outline-none transition focus:border-[#202020] sm:max-w-[300px]"
      >
        {WEBSITE_HOSTING_DURATIONS.map((option) => (
          <option key={option.years} value={option.years}>
            {option.label} — ₹{option.price.toLocaleString()} ({gstSuffix})
          </option>
        ))}
      </select>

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
