import React, { useState, useRef, useEffect } from "react";

export const StyledSelect = ({
  name,
  value,
  options,
  onChange,
  placeholder = "Select option",
}) => {
    
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  //  click outside to close
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selectedLabel = options.find((o) => o === value);

  return (
    <div ref={ref} className="relative w-full" onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}>
      {/* SELECT BUTTON */}
      <button
        type="button"
        aria-label={name}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`
          w-full px-3 py-2 text-left text-sm bg-white
          border border-gray-300 rounded-xl
          flex items-center justify-between
          focus:outline-none shadow-sm
          ${open ? "rounded-b-none" : "border-gray-300"}
        `}
      >
        <span className={value ? "text-gray-900" : "text-gray-400"}>
          {selectedLabel || placeholder}
        </span>

        {/* Arrow */}
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* DROPDOWN */}
      {open && (
        <ul
          className="
            absolute left-0 top-full z-10 w-full
            bg-white border border-gray-300 border-t-0
            rounded-b-xl shadow-lg
            max-h-50 overflow-y-auto
          "
        >
          {options.map((opt) => (
            <li key={opt}>
              <button type="button" onClick={() => {
                onChange({
                  target: { name, value: opt },
                });
                setOpen(false);
              }}
              className={`
                w-full text-left px-3 py-2 text-sm cursor-pointer
                hover:bg-indigo-50 
                ${value === opt ? "bg-indigo-100 font-medium" : ""}
              `}
            >
              {opt}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
