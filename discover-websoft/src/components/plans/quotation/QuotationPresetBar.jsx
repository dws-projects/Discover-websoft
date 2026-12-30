export default function QuotationPresetBar({
  service,
  selectedPlan,
  quotationSelection,
  setQuotationSelection,
}) {
  const defaultPlanSlug =
    selectedPlan?.slug || service?.plans?.[0]?.slug || "";

  const hasWebsite =
    Boolean(quotationSelection?.selections?.website) &&
    quotationSelection.selections.website !== "none";
  const hasDomain = (quotationSelection?.domainYears ?? 1) > 0;
  const hasHosting = (quotationSelection?.hostingYears ?? 1) > 0;
  const hasEmail =
    quotationSelection?.businessEmailTier !== "none" &&
    (quotationSelection?.businessEmailCount ?? 1) > 0;

  let activePreset = "custom";
  if (hasWebsite && !hasDomain && !hasHosting && !hasEmail) {
    activePreset = "only-website";
  } else if (!hasWebsite && !hasDomain && hasHosting && !hasEmail) {
    activePreset = "only-hosting";
  } else if (!hasWebsite && hasDomain && !hasHosting && !hasEmail) {
    activePreset = "only-domain";
  } else if (!hasWebsite && !hasDomain && !hasHosting && hasEmail) {
    activePreset = "only-email";
  } else if (hasWebsite && hasDomain && hasHosting && hasEmail) {
    activePreset = "full";
  }

  const websiteLabel =
    service?.quotationType === "ecommerce" ? "Only E-Commerce" : "Only Website";

  const presets = [
    {
      id: "full",
      label: "Full Package",
      apply: () =>
        setQuotationSelection((prev) => ({
          ...prev,
          selections: {
            ...prev.selections,
            website:
              prev.selections?.website && prev.selections.website !== "none"
                ? prev.selections.website
                : defaultPlanSlug,
          },
          domainYears: (prev.domainYears ?? 0) > 0 ? prev.domainYears : 1,
          hostingYears: (prev.hostingYears ?? 0) > 0 ? prev.hostingYears : 1,
          businessEmailTier:
            prev.businessEmailTier && prev.businessEmailTier !== "none"
              ? prev.businessEmailTier
              : "5gb",
          businessEmailYears: prev.businessEmailYears || 1,
          businessEmailCount:
            (prev.businessEmailCount ?? 0) > 0 ? prev.businessEmailCount : 1,
        })),
    },
    {
      id: "only-website",
      label: websiteLabel,
      apply: () =>
        setQuotationSelection((prev) => ({
          ...prev,
          selections: {
            ...prev.selections,
            website:
              prev.selections?.website && prev.selections.website !== "none"
                ? prev.selections.website
                : defaultPlanSlug,
          },
          domainYears: 0,
          hostingYears: 0,
          businessEmailTier: "none",
          businessEmailCount: 0,
        })),
    },
    {
      id: "only-hosting",
      label: "Only Hosting",
      apply: () =>
        setQuotationSelection((prev) => ({
          ...prev,
          selections: {
            ...prev.selections,
            website: "none",
          },
          domainYears: 0,
          hostingYears: (prev.hostingYears ?? 0) > 0 ? prev.hostingYears : 1,
          businessEmailTier: "none",
          businessEmailCount: 0,
          extraPages: 0,
          products: 0,
          mockups: 0,
        })),
    },
    {
      id: "only-domain",
      label: "Only Domain",
      apply: () =>
        setQuotationSelection((prev) => ({
          ...prev,
          selections: {
            ...prev.selections,
            website: "none",
          },
          domainYears: (prev.domainYears ?? 0) > 0 ? prev.domainYears : 1,
          hostingYears: 0,
          businessEmailTier: "none",
          businessEmailCount: 0,
          extraPages: 0,
          products: 0,
          mockups: 0,
        })),
    },
    {
      id: "only-email",
      label: "Only Business Email",
      apply: () =>
        setQuotationSelection((prev) => ({
          ...prev,
          selections: {
            ...prev.selections,
            website: "none",
          },
          domainYears: 0,
          hostingYears: 0,
          businessEmailTier:
            prev.businessEmailTier && prev.businessEmailTier !== "none"
              ? prev.businessEmailTier
              : "5gb",
          businessEmailYears: prev.businessEmailYears || 1,
          businessEmailCount:
            (prev.businessEmailCount ?? 0) > 0 ? prev.businessEmailCount : 1,
          extraPages: 0,
          products: 0,
          mockups: 0,
        })),
    },
  ];

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E6C980] bg-[#FDF0D2] p-2.5 shadow-sm">
      <span className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#202020]">
        Quotation Type:
      </span>
      {presets.map((preset) => {
        const isActive = activePreset === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={preset.apply}
            className={`rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition-all ${
              isActive
                ? "bg-[#202020] text-[#F7D38A] shadow-sm"
                : "border border-[#D8B979] bg-[#FFF8E8] text-[#202020] hover:bg-[#FFE9B9]"
            }`}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}
