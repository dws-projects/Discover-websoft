import { useState } from "react";

export default function FAQ({
  faqData,
  bubbleBg,
  headingBg,
  girlImg,
  faqOpenIcon,
  faqCloseIcon,
}) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <>
      {/* ==========================================================
          FAQ SECTION
      =========================================================== */}
      <section
  className="relative overflow-hidden bg-[#FDF6E8] py-14 sm:py-20"
        style={{
          backgroundImage: `url(${bubbleBg})`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="relative text-center">
            <img
              src={headingBg}
              alt=""
              draggable="false"
              className="
                pointer-events-none
                absolute
                left-1/2
                top-1/2
                w-[980px]
                -translate-x-1/2
                -translate-y-1/2
                select-none
              "
            />
            <div className="relative z-10">
              <h2 className="text-[28px] font-extrabold leading-tight text-black sm:text-[36px] lg:text-[44px]">
                Frequently{" "}
                <span className="text-[#F5A623]">Asked Questions</span>
              </h2>
             <p className="mx-auto mt-4 max-w-[620px] text-[15px] leading-[26px] text-black sm:text-[16px]">
                Discover how our services have helped businesses grow through
                real experiences, success stories, and client feedback.
              </p>
            </div>
          </div>

      <div className="mt-10 flex flex-col items-center gap-8 lg:mt-12 lg:flex-row lg:items-start lg:gap-12 xl:gap-16">
         <div className="mt-1 flex w-full max-w-[360px] items-end justify-center lg:shrink-0">
              <img
                src={girlImg}
                alt="FAQ Girl"
                draggable="false"
                className="h-auto max-h-[380px] w-auto max-w-full object-contain select-none lg:max-h-[480px]"
              />
            </div>

           <div className="mt-0 w-full flex-1 lg:mt-2">
              <div className="space-y-4">
                {faqData.map((faq, index) => {
                  const isOpen = openIndex === index;

                  return (
                    <div
                      key={faq.id}
                      className="transition-all duration-300"
                    >
                      <div
                        className="
                          overflow-hidden
                          rounded-[18px]
                          border
                          border-[#F3D08A]
                          bg-gradient-to-r
                          from-[#FFE7B2]
                          to-[#FFD78D]
                          shadow-[0_8px_18px_rgba(0,0,0,.08)]
                        "
                      >
                        {/* Question */}
                        <button
                          onClick={() => setOpenIndex(isOpen ? -1 : index)}
                          className="
                            flex
                            w-full
                            items-center
                            justify-between
                            gap-4
                            px-5 py-4 text-left sm:px-7 sm:py-5">
                          <span className="text-left text-[15px] leading-[1.45] font-semibold text-black sm:text-[17px]">
                            {faq.question}
                          </span>
                          <img
                            src={isOpen ? faqOpenIcon : faqCloseIcon}
                            alt=""
                            className="h-5 w-5 shrink-0"
                          />
                        </button>

                        {/* Answer */}
                        <div
                          className={`overflow-hidden transition-all duration-500 ease-in-out ${
                            isOpen ? "max-h-[320px]" : "max-h-0"
                          }`}
                        >
                         <div className="border-t border-[#F2D08E] px-5 py-4 sm:px-7 sm:py-5">
                            <p className="text-[14px] leading-[1.6] text-black sm:text-[15px]">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
