import { DOMAIN_DURATIONS, getDomainPrice } from "../../../data/domainPricing";
import { useGstMode } from "../../../hooks/useManagedServices";
import CustomSelect from "./CustomSelect";

export default function DomainDurationSelector({
  domainYears = 1,
  onChange,
}) {
  const gstMode = useGstMode();
  const gstSuffix = gstMode === "inclusive" ? "Incl. GST" : "+ GST";
  const selectedPrice = getDomainPrice(domainYears);

  const options = DOMAIN_DURATIONS.map((option) => ({
    value: option.years,
    label: `${option.label} — ₹${option.price.toLocaleString()} (${gstSuffix})`,
  }));

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <CustomSelect
        ariaLabel="Select domain duration"
        value={Number(domainYears || 1)}
        options={options}
        onChange={(val) => onChange(Number(val))}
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
