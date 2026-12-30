import {
  ECOMMERCE_HOSTING_PLANS,
  WEBSITE_HOSTING_DELIVERABLES,
  WEBSITE_HOSTING_DURATIONS,
  getEcommerceHostingPlan,
} from "../../../data/domainPricing";

function DeliverablesList({ title, items }) {
  return (
    <div className="rounded-xl border border-[#E7CF99] bg-[#FFF8E8] px-3.5 py-2.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#A66A0A]">
        {title}
      </p>
      <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item} className="flex items-center gap-2 text-[11.5px] font-semibold text-[#202020]">
            <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#F5A623] text-[9px] font-bold text-white">
              ✓
            </span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HostingSelector({
  mode = "website",
  hostingYears = 1,
  ecommerceHostingPlan = "plan-1",
  onChangeYears,
  onChangePlan,
}) {
  if (mode === "ecommerce") {
    const activePlan = getEcommerceHostingPlan(ecommerceHostingPlan);
    return (
      <div className="w-full space-y-3">
        <div className="flex flex-wrap gap-2">
          {ECOMMERCE_HOSTING_PLANS.map((plan) => {
            const active = activePlan.id === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => onChangePlan?.(plan.id)}
                className={`rounded-xl border px-3 py-1.5 text-left transition ${
                  active
                    ? "border-[#202020] bg-[#202020] text-[#F5C15C] shadow-sm"
                    : "border-[#E7CF99] bg-[#FCEBC5] text-[#202020] hover:border-[#F5A623] hover:bg-[#FFF4DB]"
                }`}
              >
                <span className="block text-[11px] font-bold leading-tight">
                  {plan.name}
                </span>
                <span
                  className={`block text-[10px] font-semibold ${
                    active ? "text-white" : "text-[#5B4518]"
                  }`}
                >
                  [{plan.limitLabel}]
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[1, 2, 3, 4].map((years) => {
            const active = Number(hostingYears || 1) === years;
            const price = activePlan.prices[years];
            return (
              <button
                key={years}
                type="button"
                onClick={() => onChangeYears?.(years)}
                className={`rounded-xl border px-3.5 py-2 text-left transition ${
                  active
                    ? "border-[#202020] bg-[#202020] text-[#F5C15C] shadow-sm"
                    : "border-[#E7CF99] bg-[#FCEBC5] text-[#202020] hover:border-[#F5A623] hover:bg-[#FFF4DB]"
                }`}
              >
                <span className="block text-[12px] font-bold leading-tight">
                  Year {years}
                </span>
                <span
                  className={`mt-0.5 block text-[11px] font-semibold ${
                    active ? "text-white" : "text-[#5B4518]"
                  }`}
                >
                  ₹{price.toLocaleString()} + GST
                </span>
              </button>
            );
          })}
        </div>

        <DeliverablesList
          title={`E-Commerce ${activePlan.name} Hosting Deliverables`}
          items={activePlan.deliverables}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {WEBSITE_HOSTING_DURATIONS.map((option) => {
          const active = Number(hostingYears || 1) === option.years;
          return (
            <button
              key={option.years}
              type="button"
              onClick={() => onChangeYears?.(option.years)}
              className={`rounded-xl border px-3.5 py-2 text-left transition ${
                active
                  ? "border-[#202020] bg-[#202020] text-[#F5C15C] shadow-sm"
                  : "border-[#E7CF99] bg-[#FCEBC5] text-[#202020] hover:border-[#F5A623] hover:bg-[#FFF4DB]"
              }`}
            >
              <span className="block text-[12px] font-bold leading-tight">
                {option.label}
              </span>
              <span
                className={`mt-0.5 block text-[11px] font-semibold ${
                  active ? "text-white" : "text-[#5B4518]"
                }`}
              >
                ₹{option.price.toLocaleString()} + GST
              </span>
            </button>
          );
        })}
      </div>

      <DeliverablesList
        title="Basic Hosting Deliverables"
        items={WEBSITE_HOSTING_DELIVERABLES}
      />
    </div>
  );
}
