import {
  BUSINESS_EMAIL_TIERS,
  getBusinessEmailTier,
} from "../../../data/domainPricing";

export default function BusinessEmailSelector({
  tierId = "5gb",
  years = 1,
  count = 1,
  onChangeTier,
  onChangeYears,
  onChangeCount,
}) {
  const activeTier = getBusinessEmailTier(tierId);

  return (
    <div className="w-full space-y-3">
      {/* Storage Tiers */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {BUSINESS_EMAIL_TIERS.map((tier) => {
            const active = activeTier.id === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onChangeTier?.(tier.id)}
                className={`rounded-xl border px-3.5 py-2 text-left text-[12px] font-bold transition ${
                  active
                    ? "border-[#202020] bg-[#202020] text-[#F5C15C] shadow-sm"
                    : "border-[#E7CF99] bg-[#FCEBC5] text-[#202020] hover:border-[#F5A623] hover:bg-[#FFF4DB]"
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>

        {/* Number of Mails Stepper */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wide text-[#202020]">
            Mails:
          </span>
          <div className="flex items-center overflow-hidden rounded-xl border border-[#E7CF99] bg-[#FCEBC5]">
            <button
              type="button"
              onClick={() => onChangeCount?.(Math.max(0, (count ?? 1) - 1))}
              className="h-8 w-8 text-base font-bold text-[#202020] hover:bg-[#FFE9B9]"
            >
              −
            </button>
            <span className="w-8 text-center text-[12px] font-bold text-[#202020]">
              {count ?? 1}
            </span>
            <button
              type="button"
              onClick={() => onChangeCount?.((count ?? 1) + 1)}
              className="h-8 w-8 text-base font-bold text-[#202020] hover:bg-[#FFE9B9]"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Yearly Pricing */}
      <div className="flex flex-wrap items-center gap-2">
        {[1, 2, 3, 4].map((yr) => {
          const active = Number(years || 1) === yr;
          const price = activeTier.prices[yr];
          return (
            <button
              key={yr}
              type="button"
              onClick={() => onChangeYears?.(yr)}
              className={`rounded-xl border px-3.5 py-2 text-left transition ${
                active
                  ? "border-[#202020] bg-[#202020] text-[#F5C15C] shadow-sm"
                  : "border-[#E7CF99] bg-[#FCEBC5] text-[#202020] hover:border-[#F5A623] hover:bg-[#FFF4DB]"
              }`}
            >
              <span className="block text-[12px] font-bold leading-tight">
                Year {yr}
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
    </div>
  );
}
