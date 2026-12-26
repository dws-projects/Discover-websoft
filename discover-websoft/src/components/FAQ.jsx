import { useState } from "react";
import { motion } from "framer-motion";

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
        </div>

      <div className="mx-auto mt-10 flex max-w-[1440px] flex-col items-center gap-8 px-5 sm:px-8 lg:mt-12 lg:flex-row lg:items-center lg:gap-8 lg:pl-0 lg:pr-12 xl:gap-12 xl:pr-16">
         <motion.div
           initial={{ opacity: 0, x: -28 }}
           whileInView={{ opacity: 1, x: 0 }}
           viewport={{ once: true, amount: 0.2 }}
           transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
           className="hidden shrink-0 lg:block lg:w-[270px] xl:w-[320px]"
         >
              <img
                src={girlImg}
                alt="FAQ Girl"
                draggable="false"
                className="h-auto max-h-[440px] w-full object-contain object-left select-none xl:max-h-[490px]"
              />
            </motion.div>

           <div className="w-full flex-1">
              <div className="space-y-4">
                {faqData.map((faq, index) => {
                  const isOpen = openIndex === index;
                  const isIndented = index % 2 === 1;

                  return (
                    <motion.div
                      key={faq.id}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.45, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className={`transition-all duration-300 ${isIndented ? "lg:ml-14" : "lg:mr-14"}`}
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
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
      </section>
    </>
  );
}
