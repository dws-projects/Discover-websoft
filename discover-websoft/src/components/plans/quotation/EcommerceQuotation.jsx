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

export default function EcommerceQuotation({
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
        style={{ minWidth: "560px" }}
        className="
          rounded-[28px]
          border
          border-[#E6C980]
          bg-[#FCEBC5]
          shadow-[0_10px_28px_rgba(0,0,0,.08)]
        "
      >
      {/* ======================================
            HEADER
      ====================================== */}

      <div className="rounded-t-[28px] border-b border-[#E7CF99] bg-[#F7D38A] px-8 py-8">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `1.35fr repeat(${service.plans.length},1fr)`,
          }}
        >
          <div className="flex items-center">
            <h3 className="text-[15px] font-bold uppercase tracking-[2px] text-[#444]">
              Features
            </h3>
          </div>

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

      {/* ======================================
            TABLE BODY
      ====================================== */}

      <div className="bg-[#FDF0D2]">
        {service.quotationStructure.map((feature) => (
          <div
            key={feature.id}
            className="grid border-b border-[#E7CF99]"
            style={{
              gridTemplateColumns: `1.35fr repeat(${service.plans.length},1fr)`,
            }}
          >
            {/* Left Column */}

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

            {/* Right Columns */}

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
                  mode="ecommerce"
                  hostingYears={quotationSelection.hostingYears ?? 1}
                  ecommerceHostingPlan={quotationSelection.ecommerceHostingPlan || "plan-1"}
                  onChangeYears={(years) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      hostingYears: years,
                    }))
                  }
                  onChangePlan={(planId) =>
                    setQuotationSelection((prev) => ({
                      ...prev,
                      ecommerceHostingPlan: planId,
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
                          quotationSelection.selections[
                            feature.id
                          ] === plan.slug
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

         {/* ===========================================================
      EXTRA PAGE CHARGES
=========================================================== */}

<div className="flex items-center justify-between border-t border-[#E7CF99] px-6 py-5">

  <div>
    <p className="text-[15px] font-bold uppercase tracking-[1px] text-[#202020]">
      Extra Page Charges
    </p>

    <p className="mt-1 text-[13px] text-[#202020]">
      ₹{(selectedPlan?.quotation?.extraPagePrice ?? 0).toLocaleString()}/-
      Per Page
    </p>
  </div>

  <div className="flex items-center overflow-hidden rounded-xl border border-[#E7CF99]">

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

{/* ===========================================================
      PER PRODUCT CHARGES
=========================================================== */}

<div className="flex items-center justify-between border-t border-[#E7CF99] px-6 py-5">

  <div>
    <p className="text-[15px] font-bold uppercase tracking-[1px] text-[#202020]">
      Per Product Charges
    </p>

    <p className="mt-1 text-[13px] text-[#202020]">
      ₹{selectedPlan?.quotation?.perProductPrice ?? 0}/- Per Product
    </p>
  </div>

  <div className="flex items-center overflow-hidden rounded-xl border border-[#E7CF99]">

    <button
      onClick={() =>
        setQuotationSelection((prev) => ({
          ...prev,
          products: Math.max(0, prev.products - 1),
        }))
      }
      className="h-10 w-10 text-xl font-bold"
    >
      −
    </button>

    <span className="w-10 text-center font-semibold">
      {quotationSelection.products}
    </span>

    <button
      onClick={() =>
        setQuotationSelection((prev) => ({
          ...prev,
          products: prev.products + 1,
        }))
      }
      className="h-10 w-10 text-xl font-bold"
    >
      +
    </button>

  </div>

</div>

{/* ===========================================================
      PRODUCT MOCKUPS
=========================================================== */}

<div className="flex items-center justify-between border-t border-[#E7CF99] px-6 py-5">

  <div>
    <p className="text-[15px] font-bold uppercase tracking-[1px] text-[#202020]">
      Product Mockups
    </p>

    <p className="mt-1 text-[13px] text-[#202020]">
      ₹{selectedPlan?.quotation?.mockupPrice ?? 0}/- Per Mockup
    </p>
  </div>

  <div className="flex items-center overflow-hidden rounded-xl border border-[#E7CF99]">

    <button
      onClick={() =>
        setQuotationSelection((prev) => ({
          ...prev,
          mockups: Math.max(0, prev.mockups - 1),
        }))
      }
      className="h-10 w-10 text-xl font-bold"
    >
      −
    </button>

    <span className="w-10 text-center font-semibold">
      {quotationSelection.mockups}
    </span>

    <button
      onClick={() =>
        setQuotationSelection((prev) => ({
          ...prev,
          mockups: prev.mockups + 1,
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
  );
}