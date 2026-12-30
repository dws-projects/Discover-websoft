import {
  BUSINESS_EMAIL_TIERS,
  getBusinessEmailPrice,
  getBusinessEmailTier,
  resolveAddonPricing,
} from "../../../data/domainPricing";
import { useAddonPricing } from "../../../hooks/useManagedServices";
import CustomSelect from "./CustomSelect";

export default function BusinessEmailSelector({
  tierId = "5gb",
  years = 1,
  count = 1,
  onChangeTier,
  onChangeYears,
  onChangeCount,
}) {
  const addonPricing = useAddonPricing();
  const pricing = resolveAddonPricing(addonPricing);
  const isNone = tierId === "none";
  const activeTier = isNone ? null : getBusinessEmailTier(tierId);
  const tierPrices = isNone
    ? {}
    : pricing.businessEmail[activeTier.id] || activeTier.prices;
  const totalPrice = getBusinessEmailPrice(tierId, years, count, addonPricing);

  const tierOptions = [
    { value: "none", label: "Not Needed — ₹0" },
    ...BUSINESS_EMAIL_TIERS.map((tier) => ({
      value: tier.id,
      label: tier.label,
    })),
  ];

  const yearOptions = isNone
    ? []
    : [1, 2, 3, 4].map((yr) => ({
        value: yr,
        label: `Year ${yr} — ₹${Number(tierPrices[yr] ?? activeTier.prices[yr]).toLocaleString()}`,
      }));

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        <CustomSelect
          ariaLabel="Select business email storage"
          value={isNone ? "none" : activeTier.id}
          options={tierOptions}
          onChange={(val) => {
            onChangeTier?.(val);
            if (val !== "none" && (count ?? 0) === 0) {
              onChangeCount?.(1);
            }
          }}
          className="min-w-[165px]"
        />

        {!isNone && (
          <>
            <CustomSelect
              ariaLabel="Select business email duration"
              value={Number(years || 1)}
              options={yearOptions}
              onChange={(val) => onChangeYears?.(Number(val))}
              className="min-w-[185px]"
            />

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
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[14px] font-bold text-[#202020]">
          {isNone || totalPrice === 0
            ? "Not Needed (₹0)"
            : `₹${totalPrice.toLocaleString()}/-`}
        </span>
      </div>
    </div>
  );
}
