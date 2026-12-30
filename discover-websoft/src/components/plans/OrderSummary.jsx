function SummaryRow({
  label,
  value,
  bold = false,
  large = false,
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={`
          ${
            bold
              ? "font-bold"
              : "font-medium"
          }
          ${
            large
              ? "text-[14px]"
              : "text-[12.5px]"
          }
          text-[#202020]
        `}
      >
        {label}
      </span>

      <span
        className={`
          ${
            bold
              ? "font-bold"
              : "font-semibold"
          }
          ${
            large
              ? "text-[18px]"
              : "text-[12.5px]"
          }
          text-[#202020]
        `}
      >
        {typeof value === "number"
          ? `₹${value.toLocaleString()}`
          : value}
      </span>
    </div>
  );
}

import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { addToCart } from "../../features/cart/cartSlice";
import { computeDiscount } from "../../data/pricing";
import { useAddonPricing, useGstMode } from "../../hooks/useManagedServices";
import {
  getBusinessEmailPrice,
  getBusinessEmailTier,
  getDomainPrice,
  getEcommerceHostingPlan,
  getEcommerceHostingPrice,
  getEcommerceHostingSpecs,
  getWebsiteHostingPrice,
  getWebsiteHostingSpecs,
} from "../../data/domainPricing";

export default function OrderSummary({
  service,
  plan,
  quotationSelection,
  quotationMeta = {},
}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const addonPricing = useAddonPricing();
  // ==========================================
  // Selected Values
  // ==========================================

 const selectedValues = {};

if (service.quotationStructure) {
  service.quotationStructure.forEach((feature) => {
    const selectedPlanSlug =
      quotationSelection.selections[feature.id];

    const selectedPlan = service.plans.find(
      (plan) => plan.slug === selectedPlanSlug
    );

    if (feature.id === "domain" && (service.quotationType === "website" || service.quotationType === "ecommerce")) {
      selectedValues.domain = getDomainPrice(quotationSelection.domainYears ?? 1, addonPricing);
    } else if (feature.id === "hosting" && service.quotationType === "website") {
      selectedValues.hosting = getWebsiteHostingPrice(quotationSelection.hostingYears ?? 1, addonPricing);
    } else if (feature.id === "hosting" && service.quotationType === "ecommerce") {
      selectedValues.hosting = getEcommerceHostingPrice(
        quotationSelection.ecommerceHostingPlan || "plan-1",
        quotationSelection.hostingYears ?? 1,
        addonPricing
      );
    } else if (feature.id === "businessEmail" && (service.quotationType === "website" || service.quotationType === "ecommerce")) {
      selectedValues.businessEmail = getBusinessEmailPrice(
        quotationSelection.businessEmailTier || "5gb",
        quotationSelection.businessEmailYears || 1,
        quotationSelection.businessEmailCount ?? 1,
        addonPricing
      );
    } else if (selectedPlan?.quotation?.values) {
      selectedValues[feature.id] =
        selectedPlan.quotation.values[feature.id];
    } else if (feature.id === "website" && selectedPlanSlug === "none") {
      selectedValues.website = 0;
    }
  });
}
// ==========================================
// Ecommerce Extras
// ==========================================

const selectedWebsitePlan =
  service.plans.find(
    (plan) =>
      plan.slug === quotationSelection.selections.website
  ) || {};

const extraPagePrice =
  selectedWebsitePlan?.quotation?.extraPagePrice || 0;

const perProductPrice =
  selectedWebsitePlan?.quotation?.perProductPrice || 0;

const mockupPrice =
  selectedWebsitePlan?.quotation?.mockupPrice || 0;

const extraPagesTotal =
  quotationSelection.extraPages * extraPagePrice;

const productsTotal =
  quotationSelection.products * perProductPrice;

const mockupsTotal =
  quotationSelection.mockups * mockupPrice;
  // ==========================================
  // Calculations
  // ==========================================

 const subtotal =
  Object.values(selectedValues)
    .filter((value) => typeof value === "number")
    .reduce((sum, value) => sum + value, 0) +
  extraPagesTotal +
  productsTotal +
  mockupsTotal;

// A single flat 18% preview here -- the real CGST+SGST vs. IGST split
// is only determined at checkout, once the customer enters their
// delivery pincode (see QuoteConfirmButton).
const gst = subtotal * 0.18;
const grandTotal = subtotal + gst;

// ==========================================
// Current Quotation Type
// ==========================================

const quotationType = service.quotationType;

// ==========================================
// Selected Plan (Quantity Services)
// ==========================================

const selectedPlan =
  service.plans?.find(
    (plan) => plan.slug === quotationSelection.selectedPlan
  ) || service.plans?.[0];

// ==========================================
// Quantity Quotation
// ==========================================

const quantity = quotationSelection.quantity || 1;

const quantitySubtotal =
  (selectedPlan?.price || 0) * quantity;

const quantityGst = quantitySubtotal * 0.18;

const quantityGrandTotal = quantitySubtotal + quantityGst;

// ==========================================
// Whichever flow is active right now
// ==========================================

const isQuantityFlow =
  quotationType === "quantity" || quotationType === "bundle";

const gstMode = useGstMode();
const isInclusiveGst = gstMode === "inclusive";
const activeSubtotal = isQuantityFlow ? quantitySubtotal : subtotal;
const discountAmount = computeDiscount(activeSubtotal, service?.discountRule);
const discountedSubtotal = Math.max(0, activeSubtotal - discountAmount);
const activeGst = isInclusiveGst ? 0 : Math.round(discountedSubtotal * 0.18);
const activeGrandTotal = discountedSubtotal + activeGst;

  return (
    <div
      className="
h-[520px]
rounded-[24px]
border
border-[#EACB8B]
bg-[#FFE9B9]
shadow-[0_10px_24px_rgba(0,0,0,.08)]
px-6
py-6
"
    >
      <>
  {/* Header */}

  <div className="border-b border-[#E7CF99] pb-4">
   <h2 className="text-[15px] font-bold text-[#202020]">
      Order Summary
    </h2>
  </div>

  {/* Selected Items */}

  <div className="mt-4 space-y-2.5">

  {(quotationType === "quantity" || quotationType === "bundle") ? (
  <>
    <SummaryRow
      label="Plan"
      value={selectedPlan?.name}
    />

    <SummaryRow
      label="Unit Price"
      value={selectedPlan?.price}
    />

    <SummaryRow
      label={selectedPlan?.quotation?.quantityLabel || "Quantity"}
      value={quantity}
    />
  </>
) : (
  <>
    <SummaryRow
      label={
        quotationType === "ecommerce"
          ? "E-Commerce Website"
          : "Website Design"
      }
      value={
        quotationSelection.selections?.website === "none"
          ? "Not needed"
          : selectedValues.website
      }
    />

    <SummaryRow
      label={
        (quotationSelection.domainYears ?? 1) === 0
          ? "Domain"
          : `Domain (${quotationSelection.domainYears ?? 1} ${(quotationSelection.domainYears ?? 1) === 1 ? "Year" : "Years"})`
      }
      value={(quotationSelection.domainYears ?? 1) === 0 ? "Not needed" : selectedValues.domain}
    />

    <SummaryRow
      label={
        (quotationSelection.hostingYears ?? 1) === 0
          ? "Hosting"
          : quotationType === "ecommerce"
          ? `Hosting (${getEcommerceHostingPlan(quotationSelection.ecommerceHostingPlan || "plan-1").limitLabel}, ${quotationSelection.hostingYears ?? 1} ${(quotationSelection.hostingYears ?? 1) === 1 ? "Year" : "Years"})`
          : `Hosting (${quotationSelection.hostingYears ?? 1} ${(quotationSelection.hostingYears ?? 1) === 1 ? "Year" : "Years"})`
      }
      value={(quotationSelection.hostingYears ?? 1) === 0 ? "Not needed" : selectedValues.hosting}
    />

    <SummaryRow
      label={
        quotationSelection.businessEmailTier !== "none" &&
        (quotationSelection.businessEmailCount ?? 1) > 0
          ? `Business Email (${quotationSelection.businessEmailCount ?? 1} × ${getBusinessEmailTier(quotationSelection.businessEmailTier || "5gb").shortLabel}, ${quotationSelection.businessEmailYears || 1} ${(quotationSelection.businessEmailYears || 1) === 1 ? "Yr" : "Yrs"})`
          : "Business Email"
      }
      value={
        quotationSelection.businessEmailTier !== "none" &&
        (quotationSelection.businessEmailCount ?? 1) > 0
          ? selectedValues.businessEmail
          : "Not needed"
      }
    />

    {(quotationType === "website" ||
      quotationType === "ecommerce") && (
      <SummaryRow
        label={`Extra Pages (${quotationSelection.extraPages})`}
        value={`₹${extraPagesTotal.toLocaleString()}`}
      />
    )}

    {quotationType === "ecommerce" && (
      <>
        <SummaryRow
          label={`Products (${quotationSelection.products})`}
          value={`₹${productsTotal.toLocaleString()}`}
        />

        <SummaryRow
          label={`Mockups (${quotationSelection.mockups})`}
          value={`₹${mockupsTotal.toLocaleString()}`}
        />
      </>
    )}
  </>
)}
</div>

  <div className="my-5 border-t border-[#E7CF99]" />

  <div className="space-y-2.5">
    <SummaryRow
      label="SUBTOTAL"
      value={`₹${activeSubtotal.toLocaleString()}`}
      bold
    />

    {discountAmount > 0 && (
      <SummaryRow
        label={
          service?.discountRule?.discountType === "flat"
            ? "Discount"
            : `Discount (${service?.discountRule?.discountValue}% OFF)`
        }
        value={`-₹${discountAmount.toLocaleString()}`}
      />
    )}

    <SummaryRow
      label={isInclusiveGst ? "GST (18%)" : "GST (18%)"}
      value={isInclusiveGst ? "Included" : `₹${activeGst.toLocaleString()}`}
    />
  </div>

  <div className="my-5 border-t border-[#E7CF99]" />

  <SummaryRow
    label="GRAND TOTAL"
    value={`₹${activeGrandTotal.toLocaleString()}`}
    large
  />

  <button
    type="button"
    disabled={activeSubtotal <= 0}
    onClick={() => {
      const hasWebsitePlan =
        Boolean(quotationSelection.selections?.website) &&
        quotationSelection.selections.website !== "none";
      const hasDomain = (quotationSelection.domainYears ?? 1) > 0;
      const hasHosting = (quotationSelection.hostingYears ?? 1) > 0;
      const hasEmail =
        quotationSelection.businessEmailTier !== "none" &&
        (quotationSelection.businessEmailCount ?? 1) > 0;

      let quotationMode = "Customised Package";
      if (hasWebsitePlan && !hasDomain && !hasHosting && !hasEmail) {
        quotationMode = quotationType === "ecommerce" ? "Only E-Commerce" : "Only Website";
      } else if (!hasWebsitePlan && !hasDomain && hasHosting && !hasEmail) {
        quotationMode = "Only Hosting";
      } else if (!hasWebsitePlan && hasDomain && !hasHosting && !hasEmail) {
        quotationMode = "Only Domain";
      } else if (!hasWebsitePlan && !hasDomain && !hasHosting && hasEmail) {
        quotationMode = "Only Business Email";
      }

      const hostingSpecs =
        !hasHosting
          ? []
          : quotationType === "ecommerce"
          ? getEcommerceHostingSpecs(
              quotationSelection.ecommerceHostingPlan || "plan-1",
              addonPricing
            ).filter((s) => s.trim())
          : quotationType === "website"
          ? getWebsiteHostingSpecs(addonPricing).filter((s) => s.trim())
          : [];

      dispatch(
        addToCart({
          slug: quotationMeta.planSlug,
          name: quotationMeta.planName,
          price: discountedSubtotal,
          image: plan?.image,
          serviceSlug: quotationMeta.serviceSlug,
          serviceTitle: service?.title,
          subServiceSlug: quotationMeta.subServiceSlug,
          quotationType: quotationMeta.quotationType,
          details: {
            ...quotationSelection,
            quotationMode,
            deliverables:
              hasWebsitePlan && Array.isArray(plan?.deliverables)
                ? plan.deliverables
                : [],
            hostingSpecifications: hostingSpecs,
          },
        })
      );
      navigate("/cart");
    }}
    className="
      mt-6
      h-[42px]
      w-full
      rounded-xl
      bg-[#202020]
      text-[13px]
      font-bold
      tracking-[2px]
      text-[#F7D38A]
      transition-all
      hover:bg-black
      disabled:cursor-not-allowed
      disabled:opacity-40
    "
  >
    CONFIRM SELECTION
  </button>

  <p className="mt-3 text-center text-[10px] text-[#202020]">
    * TERMS AND CONDITIONS APPLY
  </p>
</>
    </div>
  );
}
