import { memo } from "react";

// The top sheet is a ruled surface. Each curve is a slice between the
// back and front margins, with a small phase shift through the fold.
const strokes = Array.from({ length: 19 }, (_, i) => {
  const t = i / 18;
  const lerp = (a: number, b: number) => +(a + (b - a) * t).toFixed(2);
  return `M${lerp(225, 103)} ${lerp(47, 110)}
 C${lerp(271, 166)} ${lerp(31, 108)} ${lerp(315, 240)} ${lerp(79, 164)} ${lerp(365, 288)} ${lerp(39, 119)}
 S${lerp(470, 371)} ${lerp(28, 105)} ${lerp(508, 425)} ${lerp(36, 112)}`;
});
const points = [
  [103, 110],
  [225, 47],
  [508, 36],
  [425, 112],
  [103, 223],
  [506, 189],
  [377, 256],
  [378, 201],
];
export const Paper = memo(function Paper() {
  return (
    <svg aria-hidden="true" className="paper" viewBox="0 0 600 285" fill="none">
      <defs>
        <linearGradient id="paper-edge" x1="0" y1="0" x2="0.75" y2="1">
          <stop stopColor="#508873" />
          <stop offset=".5" stopColor="#cdffef" />
          <stop offset="1" stopColor="#78cdab" />
        </linearGradient>
        <linearGradient id="layer" x1="0" y1="0" x2="0.22" y2="1">
          <stop stopColor="#0c1412" />
          <stop offset=".76" stopColor="#0d1d18" />
          <stop offset="1" stopColor="#1b3b30" />
        </linearGradient>
        <linearGradient id="fold" x1="0" x2="1" y1="0" y2="0.23">
          <stop stopColor="#284e3e" />
          <stop offset=".3" stopColor="#0c1915" />
          <stop offset=".46" stopColor="#173126" />
          <stop offset=".55" stopColor="#305f4e" />
          <stop offset=".69" stopColor="#0d1f1a" />
          <stop offset=".89" stopColor="#0b1513" />
          <stop offset="1" stopColor="#396150" />
        </linearGradient>
        <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <path id="base-page" d="M103 223 232 157 506 189 377 256Z" />
        <path id="invoice" d="M112 171 224 113 492 133 378 201Z" />
        <path
          id="wave"
          d="M225 47 C271 31 315 79 365 39 S470 28 508 36 Q465 62 425 112 C371 105 336 75 288 119 S166 108 103 110Z"
        />
        <g id="planes">
          <use href="#base-page" />
          <use href="#invoice" />
          <use href="#wave" />
        </g>
      </defs>
      <g stroke="#98c8b8" strokeWidth=".85">
        <path d="M0 143h21m-10 -11v22m568 -11h21m-10 -11v22" />
        <path
          d="M25 143H99M511 143H575M300 3V54M300 247V285M103 110V223M425 112V231M508 36L506 189M378 201V256"
          strokeDasharray="2 4"
        />
      </g>
      <use
        href="#planes"
        stroke="#77ffc5"
        filter="url(#bloom)"
        opacity=".29"
        strokeWidth="2"
      />
      <g stroke="url(#paper-edge)" strokeLinejoin="round">
        <use href="#base-page" fill="url(#layer)" />
        <path
          d="m171 217 12 -7 15 2 -13 7z m23 -15 11 -7 16 2 -13 7z M176 214l6 3 18 -7m-1 -10 7 2 16 -7M210 218l81 9m-75 -12 71 8m-56 -22 100 11m-109 -6 101 11"
          strokeWidth=".9"
        />
        <use href="#invoice" fill="url(#layer)" />
        <path
          d="m285 168 46 -34 82 12 -36 32z m-82 -44 83 8m-97 0 85 8m-98 0 86 8m-99 0 85 8m-97 0 65 6M295 161l90 10m-81 -17 88 10m-78 -17 84 11m-76 -17 83 11m-79 20 39 -33"
          strokeWidth=".85"
        />
        <use href="#wave" fill="url(#fold)" />
        <path
          d="m211 68 21 -12 39 4 -20 12z"
          fill="#81cfa9"
          fillOpacity=".35"
        />
        <path
          d="m189 78 82 9m-91 -4 80 9m-89 -4 54 6m-63 -1 56 6m-66 -1 33 4"
          strokeWidth="1.1"
        />
      </g>
      {strokes.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="url(#paper-edge)"
          strokeWidth={i % 3 === 0 ? 0.92 : 0.6}
          opacity={i % 3 === 0 ? 0.76 : 0.53}
          strokeDasharray="350"
          strokeDashoffset="-125"
        />
      ))}
      <use href="#wave" stroke="url(#paper-edge)" strokeWidth="1.1" />
      {points.map(([x, y], i) => (
        <g key={i}>
          <circle
            cx={x}
            cy={y}
            r="4"
            fill="#70ffd3"
            opacity=".7"
            filter="url(#bloom)"
          />
          <circle cx={x} cy={y} r={i === 1 ? 1.8 : 2.55} fill="#dcfff3" />
        </g>
      ))}
    </svg>
  );
});
