import {
  BUSINESS_EMAIL_TIERS,
  getBusinessEmailPrice,
  getBusinessEmailTier,
} from "../../../data/domainPricing";
import { useGstMode } from "../../../hooks/useManagedServices";

export default function BusinessEmailSelector({
  tierId = "5gb",
  years = 1,
  count = 1,
  onChangeTier,
  onChangeYears,
  onChangeCount,
}) {
  const gstMode = useGstMode();
  const gstSuffix = gstMode === "inclusive" ? "Incl. GST" : "+ GST";
  const activeTier = getBusinessEmailTier(tierId);
  const totalPrice = getBusinessEmailPrice(tierId, years, count);

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        <select
          aria-label="Select business email storage"
          value={activeTier.id}
          onChange={(e) => onChangeTier?.(e.target.value)}
          className="h-10 min-w-[150px] rounded-xl border border-[#D8B979] bg-[#FFF8E8] px-3 text-[13px] font-semibold text-[#202020] outline-none transition focus:border-[#202020]"
        >
          {BUSINESS_EMAIL_TIERS.map((tier) => (
            <option key={tier.id} value={tier.id}>
              {tier.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Select business email duration"
          value={Number(years || 1)}
          onChange={(e) => onChangeYears?.(Number(e.target.value))}
          className="h-10 min-w-[175px] rounded-xl border border-[#D8B979] bg-[#FFF8E8] px-3 text-[13px] font-semibold text-[#202020] outline-none transition focus:border-[#202020]"
        >
          {[1, 2, 3, 4].map((yr) => (
            <option key={yr} value={yr}>
              Year {yr} — ₹{activeTier.prices[yr].toLocaleString()} ({gstSuffix})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-[#202020]">
            Mails
          </span>
          <div className="flex items-center overflow-hidden rounded-xl border border-[#D8B979] bg-[#FFF8E8]">
            <button
              type="button"
              onClick={() => onChangeCount?.(Math.max(0, (count ?? 1) - 1))}
              className="h-9 w-8 text-base font-bold text-[#202020] hover:bg-[#FFE9B9]"
            >
              −
            </button>
            <span className="w-7 text-center text-[12.5px] font-bold text-[#202020]">
              {count ?? 1}
            </span>
            <button
              type="button"
              onClick={() => onChangeCount?.((count ?? 1) + 1)}
              className="h-9 w-8 text-base font-bold text-[#202020] hover:bg-[#FFE9B9]"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[15px] font-bold text-[#202020]">
          ₹{totalPrice.toLocaleString()}/-
        </span>
        <span className="rounded-full bg-[#FFE3A6] px-2.5 py-0.5 text-[10px] font-bold text-[#754A08]">
          {gstSuffix}
        </span>
      </div>
    </div>
  );
}
