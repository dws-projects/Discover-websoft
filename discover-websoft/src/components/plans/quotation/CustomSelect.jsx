import { useEffect, useRef, useState } from "react";
import { HiChevronDown } from "react-icons/hi";

export default function CustomSelect({
  value,
  options = [],
  onChange,
  ariaLabel,
  name,
  disabled = false,
  className = "",
  buttonClassName = "",
  menuClassName = "",
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected =
    options.find((opt) => String(opt.value) === String(value)) || options[0];

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={
          buttonClassName ||
          `flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-[13px] font-semibold transition disabled:opacity-60 ${
            open
              ? "border-[#202020] bg-[#FFF4DB] text-[#202020] shadow-sm"
              : "border-[#D8B979] bg-[#FFF8E8] text-[#202020] hover:border-[#F5A623]"
          }`
        }
      >
        <span className="truncate">{selected?.label}</span>
        <HiChevronDown
          className={`shrink-0 text-base transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-[#D8B979] bg-[#FFFDF7] p-1 shadow-[0_12px_28px_rgba(32,32,32,.16)] ${menuClassName}`}
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition ${
                  isSelected
                    ? "bg-[#202020] text-[#F5C15C]"
                    : "text-[#202020] hover:bg-[#FFE9B9]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <span className="ml-2 text-[11px] font-bold text-[#F5C15C]">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
