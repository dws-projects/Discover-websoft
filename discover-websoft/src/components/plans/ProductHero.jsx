import { HiOutlineChatAlt2, HiLockClosed, HiArrowRight } from "react-icons/hi";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../../features/cart/cartSlice";
import {
  ECOMMERCE_HOSTING_PLANS,
  getEcommerceHostingSpecs,
  getWebsiteHostingSpecs,
} from "../../data/domainPricing";
import { useAddonPricing, useGstMode } from "../../hooks/useManagedServices";
import GetQuoteModal from "./GetQuoteModal";

export default function ProductHero({
  service,
  plan,
  serviceSlug = service.slug,
  subServiceSlug,
  serviceTitle = service.title,
}) {
const dispatch = useDispatch();
const navigate = useNavigate();
const addonPricing = useAddonPricing();
const gstMode = useGstMode();
const [addedToCart, setAddedToCart] = useState(false);
const [quoteModalOpen, setQuoteModalOpen] = useState(false);

const cartItems = useSelector((state) => state.cart.items);
const isInCart = cartItems.some((item) => item.slug === plan.slug);


const handleAddToCart = () => {
  if (isInCart) return;

  dispatch(
    addToCart({
      ...plan,
      serviceSlug,
      subServiceSlug,
      serviceTitle,
    })
  );

  // Brief confirmation state on the button, since there's no toast
  // system in this app yet.
  setAddedToCart(true);
  setTimeout(() => setAddedToCart(false), 2000);
};

  return (
    <section className="relative overflow-hidden bg-[#FDF6E8] pt-6 pb-10 sm:pt-8 sm:pb-12 lg:pt-8 lg:pb-12">
      {/* Left Bubble */}
      <div className="pointer-events-none absolute left-[-60px] top-[80px] h-[230px] w-[230px] rounded-full bg-gradient-to-br from-white via-[#FFE6AE] to-[#F5B041] opacity-30 blur-[4px]" />

      {/* Right Bubble */}
      <div className="pointer-events-none absolute right-[-70px] top-[40px] h-[300px] w-[300px] rounded-full bg-gradient-to-br from-white via-[#FFE8BC] to-[#F5B041] opacity-50" />

      {/* Small Dot */}
      <div className="pointer-events-none absolute right-[280px] top-[110px] h-3 w-3 rounded-full bg-[#F5A623]" />

      {/* Extra decorative circles */}
      <div className="pointer-events-none absolute left-[220px] top-[10px] h-2.5 w-2.5 rounded-full bg-[#F5B041] opacity-60" />
      <div className="pointer-events-none absolute right-[120px] bottom-[60px] h-4 w-4 rounded-full bg-gradient-to-br from-white via-[#FFE6AE] to-[#F5B041] opacity-40" />

      <div className="relative z-10 mx-auto flex max-w-[1320px] flex-col items-stretch gap-6 px-5 sm:px-8 lg:flex-row lg:items-start lg:gap-10 lg:px-8">
        {/* =======================================================
              LEFT IMAGE — full-bleed, no white card/padding
        ======================================================= */}
        <div className="w-full shrink-0 lg:w-[42%] xl:w-[44%]">
          <div
            className="
              group
              relative
              overflow-hidden
              rounded-[28px]
              shadow-[0_12px_32px_rgba(0,0,0,.08)]
            "
          >
            <img
              src={plan.image}
              alt={plan.imageAlt || plan.name}
              title={plan.imageTitle || plan.name}
              draggable="false"
              className="
                h-auto aspect-[1.08/1] max-h-[380px] sm:max-h-[440px] lg:h-[430px] xl:h-[480px] lg:aspect-auto
                w-full
                object-cover
                transition-all
                duration-500
                group-hover:scale-[1.02]
              "
            />
          </div>

          {/* Admin Login */}
          <button
            onClick={() => navigate("/admin/login")}
            className="
              mt-5
              flex
              items-center
              gap-1.5
              rounded-[12px]
              px-2
              py-1
              text-[11px]
              font-semibold
              uppercase
              tracking-[1.5px]
              text-[#A9A099]
              transition-colors
              duration-300
              hover:text-[#F5A623]
            "
          >
            <HiLockClosed className="text-[12px]" />
            Admin Login
          </button>
        </div>

        {/* =======================================================
              RIGHT CONTENT
        ======================================================= */}
        <div className="flex-1 pt-2">
          {/* Top Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Badge */}
            {plan.tag?.trim() ? (
              <span
                className="
                  rounded-[10px]
                  bg-[#F5A623]
                  px-5
                  py-2.5
                  text-[11px]
                  font-bold
                  tracking-[2px]
                  text-[#202020]
                "
              >
                {plan.tag}
              </span>
            ) : (
              <span />
            )}

            {/* Buttons — white pill, thin neutral border, black text/icon */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuoteModalOpen(true)}
                className="
                  flex
                  h-[44px]
                  items-center
                  gap-2
                  rounded-[10px]
                  border
                  border-[#E5E0D5]
                  bg-white
                  px-5
                  text-[14px]
                  font-semibold
                  text-[#202020]
                  transition-all
                  duration-300
                  hover:border-[#F5A623]
                "
              >
                <HiOutlineChatAlt2 className="text-[16px]" />
                Get Quote
              </button>
            </div>
          </div>

          {/* Title */}
          <h1
            className="
              mt-8
             text-[26px] sm:text-[32px] lg:text-[34px]
leading-tight lg:leading-[40px]
font-black
              
              text-[#1F1F1F]
            "
          >
            {plan.name}
          </h1>

          {/* Price — Sale price + strikethrough Actual/MRP price + Admin GST mode */}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <h2 className="text-[24px] font-extrabold text-[#F5A623] sm:text-[28px]">
              ₹{Number(plan.price || 0).toLocaleString()}/-
            </h2>
            {Number(plan.originalPrice) > Number(plan.price || 0) && (
              <span className="text-[16px] font-semibold text-black/50 line-through sm:text-[18px]">
                ₹{Number(plan.originalPrice).toLocaleString()}/-
              </span>
            )}
            <span className="rounded-full bg-[#FFE9B9] px-2.5 py-0.5 text-[11px] font-bold text-[#754A08]">
              {gstMode === "inclusive" ? "Incl. GST" : "+ GST"}
            </span>
          </div>

          {/* Description */}
          <p
            className="
              mt-6
              max-w-[560px]
              text-[16px]
              leading-[22px]
              text-[#202020]
            "
          >
            {plan.description}
          </p>

          {/* ================================
      ACTION BUTTON — black bg, orange text, arrow
================================ */}
          <div className="mt-5">
            <button
              onClick={handleAddToCart}
              className="
                flex
                h-[48px]
                sm:h-[52px]
                w-full
                max-w-[520px]
                items-center
                justify-center
                gap-2
                rounded-[12px]
                bg-[#1F1F1F]
                px-8
                text-[15px]
                font-bold
                tracking-[1px]
                text-[#F5A623]
                transition-all
                duration-300
                hover:bg-[#F5A623]
                hover:text-[#1F1F1F]
              "
            >
              {addedToCart ? "ADDED TO CART" : isInCart ? "ALREADY IN CART" : "ADD TO CART"}
              <HiArrowRight className="text-[18px]" />
            </button>
          </div>

          {/* Divider */}
          <div className="my-5 h-px w-full bg-[#E6D4A4]" />

          {/* ================================
      DELIVERABLES — outlined ring icons
================================ */}
          <div>
            <h3 className="text-[19px] sm:text-[20px] font-bold text-[#202020]">
              Deliverables
            </h3>

            <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
              {plan.deliverables.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3"
                >
                  <div
                    className="
                      flex
                      h-4
                      w-4
                      shrink-0
                      items-center
                      justify-center
                      rounded-full
                      border-2
                      border-[#F5A623]
                      text-[9px]
                      font-bold
                      text-[#F5A623]
                    "
                  >
                    ✓
                  </div>

                  <span className="text-[15px] text-[#202020]">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            {(serviceSlug === "website-designing" || serviceSlug === "website-design") && (
              <div className="mt-6">
                <h4 className="text-[16px] font-bold text-[#202020]">
                  Hosting Specification
                </h4>
                <div className="mt-2.5 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                  {getWebsiteHostingSpecs(addonPricing).filter((s) => s.trim()).map((item, idx) => (
                    <div key={`${item}-${idx}`} className="flex items-center gap-3">
                      <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-[#F5A623] text-[9px] font-bold text-[#F5A623]">
                        ✓
                      </div>
                      <span className="text-[14px] text-[#202020]">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {serviceSlug === "ecommerce-website" && (() => {
              const planIndex = Math.max(
                0,
                (service?.plans || []).findIndex((p) => p.slug === plan?.slug)
              );
              const matchedHosting =
                ECOMMERCE_HOSTING_PLANS[planIndex] || ECOMMERCE_HOSTING_PLANS[0];
              const specs = getEcommerceHostingSpecs(matchedHosting.id, addonPricing).filter((s) => s.trim());
              return (
                <div className="mt-6">
                  <h4 className="text-[16px] font-bold text-[#202020]">
                    Hosting Specification ({matchedHosting.name} · {matchedHosting.limitLabel})
                  </h4>
                  <div className="mt-2.5 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                    {specs.map((item, idx) => (
                      <div key={`${item}-${idx}`} className="flex items-center gap-3">
                        <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-[#F5A623] text-[9px] font-bold text-[#F5A623]">
                          ✓
                        </div>
                        <span className="text-[14px] text-[#202020]">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {quoteModalOpen && (
        <GetQuoteModal
          service={service}
          plan={plan}
          onClose={() => setQuoteModalOpen(false)}
        />
      )}
    </section>
  );
}
