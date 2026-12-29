import React, { useId } from "react";
export function Drop({ size = 38 }) {
  const id = useId();
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 100 110"
      className="drop"
    >
      <defs>
        <radialGradient id={id} cx=".27" cy=".25" r=".84">
          <stop stopColor="#a4fff6" />
          <stop offset=".36" stopColor="#19cfcb" />
          <stop offset=".76" stopColor="#008998" />
          <stop offset=".91" stopColor="#166cb3" />
          <stop offset="1" stopColor="#85e6ff" />
        </radialGradient>
      </defs>
      <path
        fill={"url(#" + id + ")"}
        d="M46 5Q50 0 54 5C68 26 92 44 92 66A42 40 0 1 1 8 66C8 44 32 26 46 5"
      />
      <path
        d="M19 68H35L44 50L55 83L64 64H81"
        stroke="white"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="7"
        fill="none"
      />
      <path
        d="M24 48Q27 40 43 24"
        fill="none"
        stroke="white"
        opacity=".65"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Waves() {
  const id = useId();
  return (
    <svg
      className="waves"
      aria-hidden
      viewBox="0 0 1100 240"
      preserveAspectRatio="none"
    >
      <defs>
        {[
          ["#11c6c5", "#7165ed"],
          ["#ffffff", "#95dbff"],
          ["#39bedd", "#b998ff"],
        ].map(([a, b], i) => (
          <linearGradient key={i} id={id + i} x1="0" x2="1" y1=".5" y2=".7">
            <stop stopColor={a} stopOpacity="0" />
            <stop offset=".55" stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
      </defs>
      {[
        "M90 256C490 247 485 10 762 122S1000 70 1150 2",
        "M120 270C555 270 474 50 802 168S1020 44 1150 54",
        "M130 280C595 255 535 95 749 162S971 12 1150 68",
      ].map((d, i) => (
        <path
          key={i}
          d={d + "V300H90Z"}
          fill={"url(#" + id + i + ")"}
          opacity=".34"
          stroke="white"
          strokeWidth="2"
        />
      ))}
      {Array.from({ length: 21 }, (_, i) => (
        <path
          key={i}
          d={`M300 280 Q510 ${90 + i * 6} 715 ${165 + i * 3} T1160 ${25 + i * 5}`}
          stroke="white"
          strokeWidth=".85"
          opacity=".4"
          fill="none"
        />
      ))}
    </svg>
  );
}
export function Scene({ slot }) {
  const id = useId(),
    colors = [
      ["#ffe986", "#ff8934"],
      ["#b7fff6", "#009f9a"],
      ["#92dbff", "#3f7cd8"],
      ["#cbc6ff", "#6860d9"],
    ][slot];
  return (
    <svg viewBox="0 0 76 70" className="scene" aria-hidden>
      <defs>
        <linearGradient id={id} x2=".45" y2="1">
          <stop stopColor={colors[0]} />
          <stop offset="1" stopColor={colors[1]} />
        </linearGradient>
      </defs>
      <g fill={"url(#" + id + ")"} strokeLinecap="round">
        {
          [
            <g>
              <path d="M12 46a26 26 0 0 1 52 0Z" />
              <path
                d="M5 46H71M15 54H61M28 62H48M38 4V11M10 16L15 21M66 16L61 21"
                stroke="#ffa440"
                strokeWidth="5"
              />
            </g>,
            <g>
              <path
                d="M55 27Q72 22 68 37Q66 45 54 45"
                fill="none"
                stroke="#20aeaa"
                strokeWidth="6"
              />
              <path d="M9 23H59Q61 56 35 57Q9 56 9 23" />
              <ellipse cx="34" cy="23" rx="25" ry="6" fill="#9fe6df" />
              <ellipse cx="34" cy="24" rx="21" ry="4" fill="#85523c" />
              <path
                d="M8 59H62M25 13Q21 10 26 5M39 12Q35 8 40 3"
                stroke="#42bcb5"
                strokeWidth="4"
                fill="none"
              />
            </g>,
            <g>
              <path d="M44 36L63 6" stroke="#7295b4" strokeWidth="5" />
              <circle cx="47" cy="27" r="13" fill="#68be74" />
              <circle cx="24" cy="30" r="12" fill="#90d674" />
              <circle cx="33" cy="29" r="9" fill="#ff9864" />
              <path d="M5 30H71Q66 58 38 58Q10 58 5 30" />
              <path d="M7 31H69" stroke="#b2e2ff" strokeWidth="6" />
              <rect x="23" y="55" width="30" height="6" rx="3" />
            </g>,
            <g>
              <path d="M41 6A29 29 0 1 0 68 44Q29 51 41 6" />
              <path
                d="M57 7L60 16L69 19L60 22L57 31L54 22L45 19L54 16Z"
                fill="#ffc450"
              />
              <circle cx="70" cy="34" r="3" />
            </g>,
          ][slot]
        }
      </g>
    </svg>
  );
}
