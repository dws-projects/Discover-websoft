import { DOMAIN_DURATIONS, getDomainPrice, resolveAddonPricing } from "../../../data/domainPricing";
import { useAddonPricing } from "../../../hooks/useManagedServices";
import CustomSelect from "./CustomSelect";

export default function DomainDurationSelector({
  domainYears = 1,
  onChange,
}) {
  const addonPricing = useAddonPricing();
  const pricing = resolveAddonPricing(addonPricing);
  const yr = Number(domainYears ?? 1);
  const selectedPrice = getDomainPrice(yr, addonPricing);

  const options = [
    { value: 0, label: "Not Needed — ₹0" },
    ...DOMAIN_DURATIONS.map((option) => ({
      value: option.years,
      label: `${option.label} — ₹${Number(pricing.domain[option.years] ?? option.price).toLocaleString()}`,
    })),
  ];

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <CustomSelect
        ariaLabel="Select domain duration"
        value={yr}
        options={options}
        onChange={(val) => onChange(Number(val))}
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
