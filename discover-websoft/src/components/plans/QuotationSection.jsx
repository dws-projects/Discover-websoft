export default function QuotationSection({
  children,
  summary,
}) {
  return (
    <section className="relative bg-[#FDF6E8] py-[90px] overflow-hidden">

      {/* Background Bubbles */}
      <div className="absolute left-[60px] top-[100px] h-[120px] w-[120px] rounded-full bg-[#F5A623]/10 blur-sm"></div>

      <div className="absolute right-[120px] top-[60px] h-[20px] w-[20px] rounded-full bg-[#F5A623]/40"></div>

      <div className="absolute left-[45%] top-[150px] h-[12px] w-[12px] rounded-full bg-[#F5A623]/50"></div>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-10">

        {/* Heading */}

        <div className="text-center">

          <h2 className="text-[clamp(2rem,4.2vw,3.625rem)] font-extrabold leading-tight">

            <span className="text-[#202020]">
              Get Customised
            </span>{" "}

            <span className="text-[#F5A623]">
              Quotation
            </span>

          </h2>

          <p className="mt-4 text-[clamp(14px,1.2vw,17px)] text-black">

            Receive a personalized cost estimate based on your project requirements.

          </p>

        </div>

        {/* Layout */}

        <div className="mt-10 flex flex-col items-stretch gap-8 lg:mt-16 lg:flex-row lg:items-start lg:gap-10">

          {/* Left */}

          <div className="min-w-0 flex-1 overflow-x-auto">

            {children}

          </div>

          {/* Right */}

          <div className="w-full shrink-0 lg:w-[360px]">

            {summary}

          </div>

        </div>

      </div>

    </section>
  );
}
