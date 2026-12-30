import { DOMAIN_DURATIONS } from "../../../data/domainPricing";

export default function DomainDurationSelector({
  domainYears = 1,
  onChange,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {DOMAIN_DURATIONS.map((option) => {
        const active = Number(domainYears || 1) === option.years;
        return (
          <button
            key={option.years}
            type="button"
            onClick={() => onChange(option.years)}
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
  );
}
