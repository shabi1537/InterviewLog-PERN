import React, { useState } from "react";
import { FiSearch } from "react-icons/fi";

const companies = [
  "Google",
  "Microsoft",
  "Amazon",
  "Facebook",
  "Netflix",
  "Adobe",
  "Oracle",
  "Infosys",
  "TCS",
  "Wipro",
];

export const SearchBar = () => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);

  const handleSearch = () => {
    if (query.trim() !== "") {
      console.log("Searching for company:", query);
      // You can replace this with navigate(`/company/${searchInput.toLowerCase()}`)
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);

    if (value.length > 0) {
      const filtered = companies.filter((company) =>
        company.toLowerCase().startsWith(value.toLowerCase())
      );
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const handleSuggestionClick = (company) => {
    setQuery(company);
    setSuggestions([]);
  };

  return (
    <>
      <div className="relative w-34 md:w-80">
        <div className="flex items-center gap-2">
          <input
            type="text"
            className="w-full px-4 py-2 border border-gray-300 rounded-4xl shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-600 text-sm"
            placeholder="Search company..."
            value={query}
            onChange={handleInputChange}
          />
          <button onClick={handleSearch}>
            <FiSearch className="text-2xl" />
          </button>
        </div>

        {suggestions.length > 0 && (
          <ul className="absolute z-50 w-9/10 bg-white border border-t-0 border-gray-300 rounded-b-md shadow-lg max-h-60 overflow-y-auto mt-1">
            {suggestions.map((company, index) => (
              <li
                key={index}
                className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100"
                onClick={() => handleSuggestionClick(company)}
              >
                {company}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
};


