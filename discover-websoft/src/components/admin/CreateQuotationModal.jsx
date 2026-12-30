import { useEffect, useMemo, useState } from "react";
import { HiX } from "react-icons/hi";
import useManagedServices from "../../hooks/useManagedServices";
import { createAdminQuotation, downloadQuotationPdf } from "../../api/admin";
import QuotationRenderer from "../plans/quotation/QuotationRenderer";
import CustomSelect from "../plans/quotation/CustomSelect";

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
  };
}

function computeQuotationSubtotal(service, quotationSelection) {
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
      const selectedPlanSlug = quotationSelection?.selections?.[feature.id];
      const selectedPlan = service.plans.find((p) => p.slug === selectedPlanSlug);
      const val = selectedPlan?.quotation?.values?.[feature.id];
      if (typeof val === "number") sum += val;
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
  const initialService = services[0];
  const initialPlans = collectServicePlans(initialService);
  const initialPlan = initialPlans[0];

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [quotationMode, setQuotationMode] = useState("quick_quote");
  const [serviceSlug, setServiceSlug] = useState(initialService?.slug || "");
  const [planSlug, setPlanSlug] = useState(initialPlan?.slug || "custom-plan");
  const [customPlanName, setCustomPlanName] = useState(initialPlan?.name || "");
  const [baseAmount, setBaseAmount] = useState(
    initialPlan?.price ? String(initialPlan.price) : ""
  );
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
    const computed = computeQuotationSubtotal(selectedService, quotationSelection);
    if (computed > 0) {
      setBaseAmount(String(computed));
    }
  }, [hasInteractiveQuotation, selectedService, quotationSelection]);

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
  const cgst = quotationMode === "custom" ? Math.round(numericBase * 0.09) : 0;
  const sgst = quotationMode === "custom" ? Math.round(numericBase * 0.09) : 0;
  const grandTotal =
    quotationMode === "custom" ? numericBase + cgst + sgst : numericBase;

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
          ...(customRequirements.trim() ? { note: customRequirements.trim() } : {}),
        }
      : {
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
      planPrice: quotationMode === "quick_quote" ? numericBase : undefined,
      subtotal: quotationMode === "custom" ? numericBase : undefined,
      cgst: quotationMode === "custom" ? cgst : undefined,
      sgst: quotationMode === "custom" ? sgst : undefined,
      grandTotal: numericBase > 0 ? grandTotal : undefined,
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
        className={`max-h-[92vh] w-full overflow-y-auto rounded-[20px] border border-[#E7CF99] bg-[#FDF6E8] shadow-[0_20px_45px_rgba(0,0,0,.25)] ${
          hasInteractiveQuotation ? "max-w-[980px]" : "max-w-[680px]"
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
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
            <div>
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
            <div>
              <label className="block text-[12px] font-semibold text-[#202020]">
                Phone Number
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-white px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
              />
            </div>
          </div>

          {/* Service & Plan */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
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
            <div>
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

          {/* Plan display name & amount */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-[#202020]">
                Plan Name (shown on PDF)
              </label>
              <input
                type="text"
                value={customPlanName}
                onChange={(e) => setCustomPlanName(e.target.value)}
                placeholder="e.g. Custom Business Website"
                className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-white px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#202020]">
                {quotationMode === "custom" ? "Subtotal (₹)" : "Plan Price (₹)"}
              </label>
              <input
                type="number"
                min="0"
                value={baseAmount}
                onChange={(e) => setBaseAmount(e.target.value)}
                placeholder="e.g. 15000"
                className="mt-1 w-full rounded-xl border border-[#E7CF99] bg-white px-3 py-2 text-[13px] text-[#202020] outline-none focus:border-[#202020]"
              />
              {quotationMode === "custom" && numericBase > 0 && (
                <p className="mt-1 text-[11px] text-[#5b5140]">
                  CGST (9%): ₹{cgst.toLocaleString()} + SGST (9%): ₹
                  {sgst.toLocaleString()} ={" "}
                  <strong className="text-[#202020]">
                    Total: ₹{grandTotal.toLocaleString()}
                  </strong>
                </p>
              )}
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
