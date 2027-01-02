import { useEffect, useMemo, useState } from "react";
import { HiX } from "react-icons/hi";
import useManagedServices, { useAddonPricing } from "../../hooks/useManagedServices";
import { createAdminQuotation, downloadQuotationPdf } from "../../api/admin";
import QuotationRenderer from "../plans/quotation/QuotationRenderer";
import CustomSelect from "../plans/quotation/CustomSelect";
import PhoneInput from "../PhoneInput";
import { isValidEmail } from "../../utils/validation";
import {
  getBusinessEmailPrice,
  getDomainPrice,
  getEcommerceHostingPrice,
  getWebsiteHostingPrice,
} from "../../data/domainPricing";

function collectServicePlans(service) {
  if (!service) return [];
  const plans = [];

  if (Array.isArray(service.plans)) {
    for (const p of service.plans) {
      plans.push({
        slug: p.slug,
        name: p.name,
        price: Number(p.price) || 0,
        raw: p,
      });
    }
  }

  if (Array.isArray(service.subServices)) {
    for (const sub of service.subServices) {
      if (Array.isArray(sub.plans)) {
        for (const p of sub.plans) {
          plans.push({
            slug: p.slug,
            name: `${sub.title} - ${p.name}`,
            price: Number(p.price) || 0,
            subServiceSlug: sub.slug,
            raw: p,
          });
        }
      }
    }
  }

  return plans;
}

function buildInitialSelection(service, planSlug) {
  const values = {};
  if (service?.quotationStructure) {
    service.quotationStructure.forEach((item) => {
      values[item.id] = planSlug;
    });
  }
  return {
    selections: values,
    extraPages: 1,
    products: 1,
    mockups: 1,
    quantity: 1,
    selectedPlan: planSlug,
    platforms: {},
    domainYears: 1,
    hostingYears: 1,
    ecommerceHostingPlan: "plan-1",
    businessEmailTier: "5gb",
    businessEmailYears: 1,
    businessEmailCount: 1,
  };
}

function computeQuotationSubtotal(service, quotationSelection, addonPricing) {
  if (!service) return 0;
  const quotationType = service.quotationType;

  if (quotationType === "social") {
    const platforms = quotationSelection?.platforms || {};
    return Object.values(platforms).reduce(
      (sum, item) => sum + (Number(item?.price) || 0) * (Number(item?.count) || 1),
      0
    );
  }

  if (quotationType === "quantity" || quotationType === "bundle") {
    const selectedPlan =
      service.plans?.find((p) => p.slug === quotationSelection?.selectedPlan) ||
      service.plans?.[0];
    return (Number(selectedPlan?.price) || 0) * (Number(quotationSelection?.quantity) || 1);
  }

  if (service.quotationStructure && Array.isArray(service.plans)) {
    let sum = 0;
    service.quotationStructure.forEach((feature) => {
      if (feature.id === "domain" && (quotationType === "website" || quotationType === "ecommerce")) {
        sum += getDomainPrice(quotationSelection?.domainYears ?? 1, addonPricing);
      } else if (feature.id === "hosting" && quotationType === "website") {
        sum += getWebsiteHostingPrice(quotationSelection?.hostingYears ?? 1, addonPricing);
      } else if (feature.id === "hosting" && quotationType === "ecommerce") {
        sum += getEcommerceHostingPrice(
          quotationSelection?.ecommerceHostingPlan || "plan-1",
          quotationSelection?.hostingYears ?? 1,
          addonPricing
        );
      } else if (feature.id === "businessEmail" && (quotationType === "website" || quotationType === "ecommerce")) {
        sum += getBusinessEmailPrice(
          quotationSelection?.businessEmailTier || "5gb",
          quotationSelection?.businessEmailYears || 1,
          quotationSelection?.businessEmailCount ?? 1,
          addonPricing
        );
      } else {
        const selectedPlanSlug = quotationSelection?.selections?.[feature.id];
        const selectedPlan = service.plans.find((p) => p.slug === selectedPlanSlug);
        const val = selectedPlan?.quotation?.values?.[feature.id];
        if (typeof val === "number") sum += val;
      }
    });

    const selectedWebsitePlan =
      service.plans.find((p) => p.slug === quotationSelection?.selections?.website) || {};
    const extraPagePrice = selectedWebsitePlan?.quotation?.extraPagePrice || 0;
    const perProductPrice = selectedWebsitePlan?.quotation?.perProductPrice || 0;
    const mockupPrice = selectedWebsitePlan?.quotation?.mockupPrice || 0;

    sum += (Number(quotationSelection?.extraPages) || 0) * extraPagePrice;
    sum += (Number(quotationSelection?.products) || 0) * perProductPrice;
    sum += (Number(quotationSelection?.mockups) || 0) * mockupPrice;
    return sum;
  }

  return 0;
}

export default function CreateQuotationModal({ onClose, onCreated }) {
  const services = useManagedServices();
  const addonPricing = useAddonPricing();
  const initialService = services[0];
  const initialPlans = collectServicePlans(initialService);
  const initialPlan = initialPlans[0];

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerPhoneValid, setCustomerPhoneValid] = useState(false);
  const [quotationMode, setQuotationMode] = useState("quick_quote");
  const [serviceSlug, setServiceSlug] = useState(initialService?.slug || "");
  const [planSlug, setPlanSlug] = useState(initialPlan?.slug || "custom-plan");
  const [customPlanName, setCustomPlanName] = useState(initialPlan?.name || "");
  const [baseAmount, setBaseAmount] = useState(
    initialPlan?.price ? String(initialPlan.price) : ""
  );
  const [discountType, setDiscountType] = useState("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [adjustment, setAdjustment] = useState("");
  const [quotationSelection, setQuotationSelection] = useState(() =>
    buildInitialSelection(initialService, initialPlan?.slug)
  );
  const [customRequirements, setCustomRequirements] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const [submittingAction, setSubmittingAction] = useState(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const selectedService = useMemo(
    () => services.find((s) => s.slug === serviceSlug) || services[0],
    [services, serviceSlug]
  );

  const availablePlans = useMemo(
    () => collectServicePlans(selectedService),
    [selectedService]
  );

  const selectedPlanObj = useMemo(
    () =>
      selectedService?.plans?.find((p) => p.slug === planSlug) ||
      selectedService?.plans?.[0],
    [selectedService, planSlug]
  );

  const hasInteractiveQuotation = Boolean(
    quotationMode === "custom" &&
      selectedService?.quotationType &&
      (selectedService?.plans?.length || selectedService?.quotationStructure)
  );

  useEffect(() => {
    if (!hasInteractiveQuotation) return;
    const computed = computeQuotationSubtotal(selectedService, quotationSelection, addonPricing);
    setBaseAmount(String(computed));
  }, [hasInteractiveQuotation, selectedService, quotationSelection, addonPricing]);

  function handleServiceChange(nextSlug) {
    setServiceSlug(nextSlug);
    const nextService = services.find((s) => s.slug === nextSlug);
    const plans = collectServicePlans(nextService);
    const first = plans[0];
    if (first) {
      setPlanSlug(first.slug);
      setCustomPlanName(first.name);
      setBaseAmount(first.price ? String(first.price) : "");
      setQuotationSelection(buildInitialSelection(nextService, first.slug));
    } else {
      setPlanSlug("custom-plan");
      setCustomPlanName("");
      setBaseAmount("");
      setQuotationSelection(buildInitialSelection(nextService, ""));
    }
  }

  function handlePlanChange(nextPlanSlug) {
    setPlanSlug(nextPlanSlug);
    if (nextPlanSlug === "custom-plan") {
      setCustomPlanName("");
      return;
    }
    const found = availablePlans.find((p) => p.slug === nextPlanSlug);
    if (found) {
      setCustomPlanName(found.name);
      setBaseAmount(found.price ? String(found.price) : "");
      setQuotationSelection(buildInitialSelection(selectedService, found.slug));
    }
  }

  const numericBase = Number(baseAmount) || 0;
  const rawDiscount = Math.max(0, Number(discountValue) || 0);
  const discountAmount =
    discountType === "percent"
      ? Math.min(numericBase, Math.round((numericBase * rawDiscount) / 100))
      : Math.min(numericBase, rawDiscount);
  const discountedSubtotal = Math.max(0, numericBase - discountAmount);
  const cgst = quotationMode === "custom" ? Math.round(discountedSubtotal * 0.09) : 0;
  const sgst = quotationMode === "custom" ? Math.round(discountedSubtotal * 0.09) : 0;
  const adjustmentAmount = Number(adjustment) || 0;
  const grandTotal = Math.max(
    0,
    Math.round((discountedSubtotal + cgst + sgst + adjustmentAmount) * 100) / 100
  );
  const isSubtotalEditable = planSlug === "custom-plan" && !hasInteractiveQuotation;

  async function submitQuotation(action) {
    setError("");
    setSuccessMsg("");

    if (!customerName.trim()) {
      setError("Please enter the customer's name.");
      return;
    }
    if (action === "send" && !customerEmail.trim()) {
      setError("Please enter the customer's email address to send the quotation.");
      return;
    }
    if (customerEmail.trim() && !isValidEmail(customerEmail)) {
      setError("Please enter a valid customer email address (e.g. name@domain.com).");
      return;
    }
    const hasPhoneInput = customerPhone.replace(/^\+\d+\s*/, "").trim().length > 0;
    if (hasPhoneInput && !customerPhoneValid) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!serviceSlug) {
      setError("Please select a service.");
      return;
    }

    const resolvedPlanName =
      customPlanName.trim() ||
      availablePlans.find((p) => p.slug === planSlug)?.name ||
      planSlug;

    const detailsPayload = hasInteractiveQuotation
      ? {
          ...quotationSelection,
          baseSubtotal: numericBase,
          discountAmount,
          adjustmentAmount,
          ...(customRequirements.trim() ? { note: customRequirements.trim() } : {}),
        }
      : {
          baseSubtotal: numericBase,
          discountAmount,
          adjustmentAmount,
          note:
            customRequirements.trim() ||
            (quotationMode === "quick_quote"
              ? "Created by admin (Quick Quote)"
              : "Created by admin (Customised Quotation)"),
        };

    const payload = {
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      serviceSlug,
      planSlug: planSlug || "custom-plan",
      planName: resolvedPlanName,
      quotationType:
        quotationMode === "quick_quote"
          ? "quick_quote"
          : selectedService?.quotationType || "website",
      planPrice: quotationMode === "quick_quote" ? grandTotal : undefined,
      subtotal: quotationMode === "custom" ? discountedSubtotal : undefined,
      cgst: quotationMode === "custom" ? cgst : undefined,
      sgst: quotationMode === "custom" ? sgst : undefined,
      grandTotal: numericBase > 0 || grandTotal > 0 ? grandTotal : undefined,
      details: detailsPayload,
      adminNote: adminNote.trim() || undefined,
      sendEmail: action === "send",
    };

    setSubmittingAction(action);
    try {
      const result = await createAdminQuotation(payload);
      onCreated?.(result.quotation);

      if (action === "download") {
        await downloadQuotationPdf(result.quotation._id);
        setSuccessMsg("Quotation saved and PDF downloaded.");
      } else {
        setSuccessMsg(`Quotation saved and emailed to ${customerEmail.trim()}.`);
      }
    } catch (err) {
      if (err.response?.data?.quotation) {
        onCreated?.(err.response.data.quotation);
      }
      setError(
        err.response?.data?.message || "Could not create the quotation."
      );
    } finally {
      setSubmittingAction(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 p-4"
      onClick={onClose}
    >
      <div
        className={`max-h-[92vh] w-full overflow-x-hidden overflow-y-auto rounded-[20px] border border-[#E7CF99] bg-[#FDF6E8] shadow-[0_20px_45px_rgba(0,0,0,.25)] ${
          hasInteractiveQuotation ? "max-w-[1020px]" : "max-w-[760px]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7CF99] bg-[#F3DDB2] px-6 py-4">
          <div>
            <h2 className="text-[16px] font-bold text-[#202020]">
              Create &amp; Send Quotation
            </h2>
            <p className="text-[12px] text-[#5b5140]">
              Send a Quick Quote or Customised Quotation directly to any customer.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[#5b5140] hover:text-[#202020]"
            aria-label="Close"
          >
            <HiX size={20} />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Type toggle */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setQuotationMode("quick_quote")}
              className={`rounded-xl px-4 py-2 text-[12px] font-semibold transition ${
                quotationMode === "quick_quote"
                  ? "bg-[#202020] text-[#F5C15C]"
                  : "border border-[#E7CF99] bg-white text-[#5b5140]"
              }`}
            >
              Quick Quote
            </button>
            <button
              type="button"
              onClick={() => setQuotationMode("custom")}
              className={`rounded-xl px-4 py-2 text-[12px] font-semibold transition ${
                quotationMode === "custom"
                  ? "bg-[#202020] text-[#F5C15C]"
                  : "border border-[#E7CF99] bg-white text-[#5b5140]"
              }`}
            >
              Customised Quotation (with GST)
            </button>
          </div>

          {/* Customer fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="block text-[12px] font-semibold text-[#202020]">
                Customer Name *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-white px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-[12px] font-semibold text-[#202020]">
                Customer Email
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="customer@example.com"
                className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-white px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-[12px] font-semibold text-[#202020]">
                Phone Number
              </label>
              <div className="mt-1">
                <PhoneInput
                  value={customerPhone}
                  onChange={(val) => setCustomerPhone(val)}
                  onValidityChange={setCustomerPhoneValid}
                  placeholder="10-digit phone number"
                />
              </div>
            </div>
            <div className="min-w-0">
              <label className="block text-[12px] font-semibold text-[#202020]">
                Service *
              </label>
              <CustomSelect
                ariaLabel="Select service"
                value={serviceSlug}
                onChange={(val) => handleServiceChange(val)}
                options={services.map((s) => ({ value: s.slug, label: s.title }))}
                className="mt-1"
                buttonClassName="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-[#E7CF99] bg-white px-3 text-left text-[13px] font-medium text-[#202020] hover:border-[#F5A623]"
              />
            </div>
          </div>

          {/* Plan */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="block text-[12px] font-semibold text-[#202020]">
                Plan *
              </label>
              <CustomSelect
                ariaLabel="Select plan"
                value={planSlug}
                onChange={(val) => handlePlanChange(val)}
                options={[
                  ...availablePlans.map((p) => ({ value: p.slug, label: p.name })),
                  { value: "custom-plan", label: "Custom Plan" },
                ]}
                className="mt-1"
                buttonClassName="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-[#E7CF99] bg-white px-3 text-left text-[13px] font-medium text-[#202020] hover:border-[#F5A623]"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-[12px] font-semibold text-[#202020]">
                Plan Name (shown on PDF)
              </label>
              <input
                type="text"
                value={customPlanName}
                onChange={(e) => setCustomPlanName(e.target.value)}
                placeholder="e.g. Custom Business Website"
                className="mt-1 h-10 w-full rounded-xl border border-[#E7CF99] bg-white px-3 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
              />
            </div>
          </div>

          {/* Same Customised Quotation configurator as Shop/Plan pages */}
          {hasInteractiveQuotation && (
            <div className="overflow-x-auto rounded-2xl border border-[#E7CF99] bg-[#FDF6E8] p-2">
              <QuotationRenderer
                service={selectedService}
                selectedPlan={selectedPlanObj}
                quotationSelection={quotationSelection}
                setQuotationSelection={setQuotationSelection}
              />
            </div>
          )}

          {/* Fixed Subtotal + Discount / Adjustment */}
          <div className="space-y-2.5 rounded-2xl border border-[#E7CF99] bg-white/85 p-4">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-bold text-[#202020]">Sub Total</span>
                {isSubtotalEditable ? (
                  <input
                    type="number"
                    min="0"
                    value={baseAmount}
                    onChange={(e) => setBaseAmount(e.target.value)}
                    placeholder="Enter price"
                    className="w-36 rounded-lg border border-[#E7CF99] bg-white px-2.5 py-1 text-right text-[13px] font-bold text-[#202020] outline-none focus:border-[#202020]"
                  />
                ) : (
                  <span className="font-bold text-[#202020]">
                    ₹{numericBase.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <span className="font-medium text-[#5b5140]">Discount</span>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center rounded-lg border border-[#E7CF99] bg-white">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder="0"
                      className="w-20 rounded-l-lg px-2 py-1 text-right text-[12px] font-semibold text-[#202020] outline-none"
                    />
                    <div className="border-l border-[#E7CF99]">
                      <CustomSelect
                        ariaLabel="Discount type"
                        value={discountType}
                        onChange={(val) => setDiscountType(val)}
                        options={[
                          { value: "percent", label: "%" },
                          { value: "flat", label: "₹" },
                        ]}
                        buttonClassName="flex h-7 items-center gap-1 rounded-r-lg bg-[#FDF6E8] px-2 text-[11px] font-bold text-[#202020] hover:bg-[#FFE9B9]"
                        menuClassName="min-w-[64px] right-0 left-auto"
                      />
                    </div>
                  </div>
                  <span className="min-w-[72px] text-right font-semibold text-[#202020]">
                    {discountAmount > 0 ? `-${discountAmount.toFixed(2)}` : "0.00"}
                  </span>
                </div>
              </div>

              {quotationMode === "custom" && (
                <div className="flex items-center justify-between text-[12px] text-[#5b5140]">
                  <span>GST (CGST 9% + SGST 9%)</span>
                  <span className="font-semibold text-[#202020]">
                    ₹{(cgst + sgst).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <span className="font-medium text-[#5b5140]">Adjustment</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="any"
                    value={adjustment}
                    onChange={(e) => setAdjustment(e.target.value)}
                    placeholder="0.00"
                    className="w-28 rounded-lg border border-[#E7CF99] bg-white px-2 py-1 text-right text-[12px] font-semibold text-[#202020] outline-none focus:border-[#202020]"
                  />
                  <span
                    className={`min-w-[72px] text-right font-semibold ${
                      adjustmentAmount < 0 ? "text-[#C0392B]" : "text-[#202020]"
                    }`}
                  >
                    {adjustmentAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#E7CF99] pt-2 text-[15px] font-bold text-[#202020]">
                <span>Total ( ₹ )</span>
                <span>
                  ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
          </div>

          {quotationMode === "custom" && (
            <div>
              <label className="block text-[12px] font-semibold text-[#202020]">
                Custom Requirements / Scope
                <span className="font-normal text-[#8a7c5c]"> (optional)</span>
              </label>
              <input
                type="text"
                value={customRequirements}
                onChange={(e) => setCustomRequirements(e.target.value)}
                placeholder="e.g. 8 pages, payment gateway, SEO setup"
                className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-white px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
              />
            </div>
          )}

          {/* Additional Note */}
          <div>
            <label className="block text-[12px] font-semibold text-[#202020]">
              Additional Note
              <span className="font-normal text-[#8a7c5c]">
                {" "}
                (optional -- included in email &amp; PDF)
              </span>
            </label>
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={3}
              placeholder="e.g. Discussed on call -- includes 1 year support and custom revisions."
              className="mt-1 w-full resize-none rounded-xl border border-[#E7CF99] bg-white px-3 py-2 text-[13px] text-[#202020] outline-none placeholder:text-[#a89a7c] focus:border-[#202020]"
            />
          </div>

          {error && (
            <p className="text-[12px] font-medium text-[#C0392B]">{error}</p>
          )}
          {successMsg && (
            <p className="text-[12px] font-medium text-[#1E7A46]">
              {successMsg}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end sm:gap-3">
            <button
              type="button"
              disabled={submittingAction !== null}
              onClick={() => submitQuotation("download")}
              className="w-full rounded-xl border border-[#202020] px-4 py-2.5 text-center text-[13px] font-semibold text-[#202020] hover:bg-black/5 disabled:opacity-60 sm:w-auto"
            >
              {submittingAction === "download"
                ? "Preparing PDF..."
                : "Save & Download PDF"}
            </button>
            <button
              type="button"
              disabled={submittingAction !== null}
              onClick={() => submitQuotation("send")}
              className="w-full rounded-xl bg-[#202020] px-5 py-2.5 text-center text-[13px] font-semibold text-[#F5C15C] hover:bg-black disabled:opacity-60 sm:w-auto"
            >
              {submittingAction === "send"
                ? "Sending Email..."
                : "Save & Send Email"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
