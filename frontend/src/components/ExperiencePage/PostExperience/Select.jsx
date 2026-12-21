import React, { useState, useRef, useEffect } from "react";

export const Select = ({
    name,
    value,
    options,
    onChange,
    placeholder = "Select option",
}) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    // close on outside click
    useEffect(() => {
        const handler = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    // find selected option label from value
    const selectedOption = options.find(
        (item) => item.value === value  
    );

    return (
        <div ref={ref} className="relative" onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}>
            {/* SELECT BUTTON */}
            <button type="button" aria-label={name} aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`
                    w-full px-4 py-2 rounded-xl focus:ring-1 focus:ring-gray-300 bg-gray-100
                    flex items-center justify-between
                    focus:outline-none 
                    ${open ? "rounded-b-none" : "border-gray-300"}
                `}
            >
                <span className={selectedOption ? "text-gray-900" : "text-gray-400"}>
                    {selectedOption?.label || placeholder}
                </span>

                {/* Arrow */}
                <svg
                    className={`w-4 h-4 text-black transition-transform ${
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
                        absolute left-0 top-full z-10 w-full bg-white border
                        border-gray-300 border-t-0 rounded-b-xl shadow-lg
                        max-h-48 overflow-y-auto
                    "
                >
                    {options.map((item) => (
                        <li key={item.value}>
                            <button type="button" onClick={(e) => {
                                e.stopPropagation();
                                onChange({
                                    target: { name, value: item.value },
                                });
                                setOpen(false);
                            }}
                            className={`
                                w-full text-left px-3 py-2 text-sm cursor-pointer
                                hover:bg-indigo-50 
                                ${
                                    value === item.value
                                        ? "bg-indigo-100 font-medium"
                                        : ""
                                }
                            `}
                        >
                            {item.label}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};
