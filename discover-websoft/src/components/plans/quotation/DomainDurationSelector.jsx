import { DOMAIN_DURATIONS, getDomainPrice } from "../../../data/domainPricing";
import { useGstMode } from "../../../hooks/useManagedServices";

export default function DomainDurationSelector({
  domainYears = 1,
  onChange,
}) {
  const gstMode = useGstMode();
  const gstSuffix = gstMode === "inclusive" ? "Incl. GST" : "+ GST";
  const selectedPrice = getDomainPrice(domainYears);

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <select
        aria-label="Select domain duration"
        value={Number(domainYears || 1)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-10 min-w-[210px] flex-1 rounded-xl border border-[#D8B979] bg-[#FFF8E8] px-3.5 text-[13px] font-semibold text-[#202020] outline-none transition focus:border-[#202020] sm:max-w-[300px]"
      >
        {DOMAIN_DURATIONS.map((option) => (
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
