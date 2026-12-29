import React, { createContext, useContext, useState } from "react";
const Units = createContext(false);
export const useMetric = () => useContext(Units);
export function UnitsProvider({ children }) {
  const [metric, toggle] = useState(localStorage.unit === "mmol/L");
  return (
    <Units.Provider value={metric}>
      <div className="units wrap flex justify-end items-center gap-3">
        <span>Display unit</span>
        <button
          aria-label="Use mmol/L"
          aria-pressed={metric}
          onClick={() => {
            localStorage.unit = metric ? "mg/dl" : "mmol/L";
            toggle(!metric);
          }}
        >
          <span>mg/dl</span>
          <span>mmol/L</span>
        </button>
      </div>
      {children}
    </Units.Provider>
  );
}
export function display(value, metric) {
  return value == null ? "—" : metric ? (Number(value) / 18).toFixed(1) : value;
}
export function Value({ value }) {
  const metric = useMetric();
  return (
    <>
      {display(value, metric)}{" "}
      {value != null && <small>{metric ? "mmol/L" : "mg/dl"}</small>}
    </>
  );
}
