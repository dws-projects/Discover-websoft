import DomainDurationSelector from "./DomainDurationSelector";
import HostingSelector from "./HostingSelector";
import BusinessEmailSelector from "./BusinessEmailSelector";
import QuotationPresetBar from "./QuotationPresetBar";

function CustomRadio({ checked }) {
  return (
    <div
      className={`
        flex h-[18px] w-[18px] items-center justify-center rounded-full
        border transition-all duration-200
        ${
          checked
            ? "border-[#F59E0B]"
            : "border-[#8D8D8D]"
        }
      `}
    >
      {checked && (
        <div className="h-[8px] w-[8px] rounded-full bg-[#F59E0B]" />
      )}
    </div>
  );
}
function IncludedIcon() {
  return (
    <div className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#F59E0B]">
      <svg
        width="10"
        height="10"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M20 6L9 17L4 12"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}



export default function WebsiteQuotation({
  service,
  selectedPlan,
  quotationSelection,
  setQuotationSelection,
}) {
  return (
    <div>
      <QuotationPresetBar
        service={service}
        selectedPlan={selectedPlan}
        quotationSelection={quotationSelection}
        setQuotationSelection={setQuotationSelection}
      />
      <div
        className="
          rounded-[28px]
          border
          border-[#E6C980]
          bg-[#FCEBC5]
          shadow-[0_10px_28px_rgba(0,0,0,.08)]
        "
      >
      {/* ===========================
            MOBILE CARD VIEW (< md)
      =========================== */}
      <div className="divide-y divide-[#E7CF99] bg-[#FDF0D2] md:hidden">
        {service.quotationStructure.map((feature) => (
          <div key={feature.id} className="p-4">
            <h4 className="text-[15px] font-bold text-[#202020]">
              {feature.label}
            </h4>
            {feature.description && (
              <p className="mt-1 text-[12px] leading-[16px] text-black">
                {feature.description}
              </p>
            )}

            {feature.id === "domain" ? (
              <div className="mt-3">
                <DomainDurationSelector
                  domainYears={quotationSelection.domainYears ?? 1}
                  onChange={(years) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      domainYears: years,
                    }))
                  }
                />
              </div>
            ) : feature.id === "hosting" ? (
              <div className="mt-3">
                <HostingSelector
                  mode="website"
                  hostingYears={quotationSelection.hostingYears ?? 1}
                  onChangeYears={(years) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      hostingYears: years,
                    }))
                  }
                />
              </div>
            ) : feature.id === "businessEmail" ? (
              <div className="mt-3">
                <BusinessEmailSelector
                  tierId={quotationSelection.businessEmailTier || "5gb"}
                  years={quotationSelection.businessEmailYears || 1}
                  count={quotationSelection.businessEmailCount ?? 1}
                  onChangeTier={(tier) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      businessEmailTier: tier,
                    }))
                  }
                  onChangeYears={(years) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      businessEmailYears: years,
                    }))
                  }
                  onChangeCount={(count) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      businessEmailCount: count,
                    }))
                  }
                />
              </div>
            ) : (
            <div className="mt-3 space-y-2">
              {feature.id === "website" && (
                <button
                  type="button"
                  onClick={() =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      selections: {
                        ...prev.selections,
                        website: "none",
                      },
                    }))
                  }
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    quotationSelection.selections?.website === "none"
                      ? "border-[#202020] bg-[#202020] text-[#F7D38A]"
                      : "border-[#E7CF99] bg-[#FCEBC5]/60 text-[#202020]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CustomRadio
                      checked={quotationSelection.selections?.website === "none"}
                    />
                    <span className="text-[13px] font-semibold">
                      Not Needed
                    </span>
                  </span>
                  <span className="text-[13px] font-bold">₹0/-</span>
                </button>
              )}
              {service.plans.map((plan) => {
                const value = plan.quotation?.values?.[feature.id] ?? 0;
                const isSelected =
                  quotationSelection.selections[feature.id] === plan.slug;

                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() =>
                      setQuotationSelection((prev) => ({
                        ...prev,
                        selections: {
                          ...prev.selections,
                          [feature.id]: plan.slug,
                        },
                      }))
                    }
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? "border-[#F5A623] bg-[#FFF4DB]"
                        : "border-[#E7CF99] bg-[#FCEBC5]/60"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {feature.type === "included" ? (
                        <IncludedIcon />
                      ) : feature.id === "businessEmail" ? (
              <div className="mt-3">
                <BusinessEmailSelector
                  tierId={quotationSelection.businessEmailTier || "5gb"}
                  years={quotationSelection.businessEmailYears || 1}
                  count={quotationSelection.businessEmailCount ?? 1}
                  onChangeTier={(tier) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      businessEmailTier: tier,
                    }))
                  }
                  onChangeYears={(years) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      businessEmailYears: years,
                    }))
                  }
                  onChangeCount={(count) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      businessEmailCount: count,
                    }))
                  }
                />
              </div>
            ) : (
                        <CustomRadio checked={isSelected} />
                      )}
                      <span className="text-[13px] font-semibold text-[#202020]">
                        {plan.subtitle || plan.name}
                      </span>
                    </span>
                    <span className="text-[13px] font-bold text-[#202020]">
                      {feature.type === "included"
                        ? "Included"
                        : `₹${value.toLocaleString()}/-`}
                    </span>
                  </button>
                );
              })}
            </div>
            )}
          </div>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.5px] text-[#202020]">
            Extra Page Charges: ₹
            {(selectedPlan?.quotation?.extraPagePrice ?? 0).toLocaleString()}/- Per Page
          </p>
          <div className="flex items-center overflow-hidden rounded-xl border border-[#E7CF99] bg-[#FCEBC5]">
            <button
              type="button"
              onClick={() =>
                setQuotationSelection((prev) => ({
                  ...prev,
                  extraPages: Math.max(0, prev.extraPages - 1),
                }))
              }
              className="h-9 w-9 text-lg font-bold"
            >
              −
            </button>
            <span className="w-9 text-center text-sm font-semibold">
              {quotationSelection.extraPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setQuotationSelection((prev) => ({
                  ...prev,
                  extraPages: prev.extraPages + 1,
                }))
              }
              className="h-9 w-9 text-lg font-bold"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* ===========================
            DESKTOP TABLE VIEW (md+)
      =========================== */}
      <div className="hidden md:block">
      {/* ===========================
            TABLE HEADER
      =========================== */}

      <div
        className="rounded-t-[28px] border-b border-[#E7CF99] bg-[#F7D38A] px-8 py-8"
      >
        <div
          className="grid"
          style={{
            gridTemplateColumns: `1.35fr repeat(${service.plans.length}, 1fr)`,
          }}
        >
          {/* Feature Column */}

          <div className="flex items-center">
            <h3 className="text-[15px] font-bold uppercase tracking-[2px] text-[#444]">
              Features
            </h3>
          </div>

          {/* Plan Columns */}

         {service.plans.map((plan) => (
  <div
    key={plan.id}
    className="flex items-center justify-center"
  >
    <h3 className="text-[18px] font-bold text-[#202020]">
      {plan.subtitle}
    </h3>
  </div>
))}
        </div>
      </div>

      {/* ===========================
            TABLE BODY
      =========================== */}

     <div className="bg-[#FDF0D2]">
  {service.quotationStructure.map((feature) => (
    <div
      key={feature.id}
      className="grid border-b border-[#E7CF99]"
      style={{
        gridTemplateColumns: `1.35fr repeat(${service.plans.length},1fr)`,
      }}
    >

      
      {/* ==========================
            FEATURE COLUMN
      ========================== */}

      <div className="p-5">
        <h4 className="text-[16px] font-semibold text-[#202020]">
          {feature.label}
        </h4>

        {feature.description && (
          <p className="mt-1 text-[11px] leading-[15px] text-[#202020]">
            {feature.description}
          </p>
        )}

        {feature.id === "website" && (
          <button
            type="button"
            onClick={() =>
              setQuotationSelection((prev) => ({
                ...prev,
                selections: {
                  ...prev.selections,
                  website: "none",
                },
              }))
            }
            className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
              quotationSelection.selections?.website === "none"
                ? "border-[#202020] bg-[#202020] text-[#F7D38A]"
                : "border-[#D8B979] bg-[#FFF8E8] text-[#202020] hover:bg-[#FFE9B9]"
            }`}
          >
            <span>Not Needed (₹0)</span>
          </button>
        )}
      </div>

      {/* ==========================
            PLAN VALUES
      ========================== */}

      {feature.id === "domain" ? (
        <div
          className="flex items-center border-l border-[#E7CF99] px-5 py-4"
          style={{ gridColumn: `span ${service.plans.length} / span ${service.plans.length}` }}
        >
          <DomainDurationSelector
            domainYears={quotationSelection.domainYears ?? 1}
            onChange={(years) =>
              setQuotationSelection((prev) => ({
                ...prev,
                domainYears: years,
              }))
            }
          />
        </div>
      ) : feature.id === "hosting" ? (
        <div
          className="flex items-center border-l border-[#E7CF99] px-5 py-4"
          style={{ gridColumn: `span ${service.plans.length} / span ${service.plans.length}` }}
        >
          <HostingSelector
            mode="website"
            hostingYears={quotationSelection.hostingYears ?? 1}
            onChangeYears={(years) =>
              setQuotationSelection((prev) => ({
                ...prev,
                hostingYears: years,
              }))
            }
          />
        </div>
      ) : feature.id === "businessEmail" ? (
        <div
          className="flex items-center border-l border-[#E7CF99] px-5 py-4"
          style={{ gridColumn: `span ${service.plans.length} / span ${service.plans.length}` }}
        >
          <BusinessEmailSelector
            tierId={quotationSelection.businessEmailTier || "5gb"}
            years={quotationSelection.businessEmailYears || 1}
            count={quotationSelection.businessEmailCount ?? 1}
            onChangeTier={(tier) =>
              setQuotationSelection((prev) => ({
                ...prev,
                businessEmailTier: tier,
              }))
            }
            onChangeYears={(years) =>
              setQuotationSelection((prev) => ({
                ...prev,
                businessEmailYears: years,
              }))
            }
            onChangeCount={(count) =>
              setQuotationSelection((prev) => ({
                ...prev,
                businessEmailCount: count,
              }))
            }
          />
        </div>
      ) : (
      service.plans.map((plan) => {
        const value =
          plan.quotation?.values?.[feature.id] ?? 0;

        return (
         <div
  key={plan.id}
  onClick={() =>
    setQuotationSelection((prev) => ({
      ...prev,
      selections: {
        ...prev.selections,
        [feature.id]: plan.slug,
      },
    }))
  }
  className="
    flex
    cursor-pointer
    items-center
    gap-3
    border-l
    border-[#E7CF99]
    px-5
    transition-all
    duration-200
    hover:bg-[#FFF4DB]
  "
>
        {feature.type === "included" ? (
  <>
    <IncludedIcon />

    <span className="font-medium text-[#F59E0B]">
      Included
    </span>
  </>
) : (
  <>
    <CustomRadio
      checked={
        quotationSelection.selections[feature.id] ===
        plan.slug
      }
    />

    <span className="text-[15px] font-medium text-[#202020]">
      ₹{value.toLocaleString()}/-
    </span>
  </>
)}
          </div>
        );
      })
      )}

      
    </div>
    
  ))}
  <div className="flex items-center justify-between rounded-b-[28px] border-t border-[#E7CF99] px-6 py-4">

  <p className="text-[14px] font-bold tracking-[1px] text-[#3D3D3D] uppercase">
    Extra Page Charges:
    <span className="ml-1">
      ₹{(selectedPlan?.quotation?.extraPagePrice ?? 0).toLocaleString()}/- Per Page
    </span>
  </p>

  <div className="flex items-center overflow-hidden rounded-xl border border-[#E7CF99] bg-[#FCEBC5]">

    <button
      onClick={() =>
        setQuotationSelection((prev) => ({
          ...prev,
          extraPages: Math.max(0, prev.extraPages - 1),
        }))
      }
      className="h-10 w-10 text-xl font-bold"
    >
      −
    </button>

    <span className="w-10 text-center font-semibold">
      {quotationSelection.extraPages}
    </span>

    <button
      onClick={() =>
        setQuotationSelection((prev) => ({
          ...prev,
          extraPages: prev.extraPages + 1,
        }))
      }
      className="h-10 w-10 text-xl font-bold"
    >
      +
    </button>

  </div>

</div>
</div>
      </div>
      </div>
    </div>
  );
}