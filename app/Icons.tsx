import type { ReactNode, SVGProps } from "react";

// Small-format drawings. Keep the ink continuous across the coloured shapes.
const blue = "var(--sky)",
  jade = "var(--sea)",
  orange = "var(--citrus)",
  base = "var(--ink)";
function draw(name: string, art: ReactNode) {
  function Drawing({
    size = 24,
    ...props
  }: SVGProps<SVGSVGElement> & { size?: number }) {
    return (
      <svg
        {...props}
        width={size}
        height={size}
        viewBox="0 0 28 28"
        aria-hidden="true"
        focusable="false"
        data-drawing={name}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {art}
      </svg>
    );
  }
  Drawing.displayName = name;
  return Drawing;
}
export const Dinner = draw(
  "Dinner",
  <>
    <path d="M10 7Q7 5 10 2m6 4q-2-2 0-4" />
    <path fill={orange} d="M2 14Q9 18 26 12 25 21 18 23L11 24Q4 23 2 14Z" />
    <path d="M10 25l9-1M4 14Q7 9 12 12Q15 8 20 11L26 5M19 14L26 9" />
  </>,
);
export const Beach = draw(
  "Beach",
  <>
    <circle cx="22" cy="6" r="3.2" fill={orange} stroke="none" />
    <path d="M11 22L16 10" />
    <path
      fill={jade}
      d="M2 10Q10-1 19 5Q25 8 25 18Q21 14 17 15Q14 11 9 12Q7 9 2 10Z"
    />
    <path fill={base} d="M9 12Q13 5 18 5Q20 8 17 15Q14 11 9 12Z" />
    <path d="M3 23q2-3 7-1t7 0t8-1" stroke={blue} strokeWidth="3" />
  </>,
);
export const Birthday = draw(
  "Birthday",
  <>
    <path fill={orange} d="M13 8Q8 6 14 1Q19 8 13 8Z" stroke="none" />
    <path d="M13 8v5M4 7l1 2m16-4-1 2" />
    <path fill={blue} d="M4 15L23 13L24 24L5 25Z" />
    <path
      fill={base}
      d="M4 18Q1 17 4 12L21 10Q26 10 24 15Q23 18 19 16Q17 15 16 19Q13 22 11 18Q10 16 8 18Q6 20 4 18Z"
    />
  </>,
);
export const Lunch = draw(
  "Lunch",
  <>
    <path fill={jade} d="M4 19Q3 8 13 7Q23 6 24 17Z" />
    <path d="M13 7l-.3-3M10 4l5-.5M2 20l24-2-3 4-17 2Z" />
    <path stroke={base} d="M8 15q0-3 3-4" />
  </>,
);
export const Cinema = draw(
  "Cinema",
  <>
    <path
      fill={orange}
      d="M5 14C-2 8 6 4 9 7C10 0 19 1 19 7C24 4 29 11 22 14Z"
    />
    <path fill={base} d="M4 11Q13 14 24 10L21 25H8Z" />
    <path stroke={blue} strokeWidth="3" d="M10 15l2 7m6-7-1 7" />
  </>,
);
export const Picnic = draw(
  "Picnic",
  <>
    <path d="M7 14C7 2 18 0 21 12M16 8Q18 2 24 3Q24 9 16 8Z" fill={jade} />
    <path fill={orange} d="M4 14L24 12L22 23L8 25Z" />
    <path d="M2 12l24-2M10 16l2 6m5-7 1 6M7 19l15-1" />
  </>,
);
export const Voice = draw(
  "Voice",
  <>
    <g transform="rotate(14 14 14)">
      <rect x="9" y="2" width="10" height="15" rx="5" fill={blue} />
      <path d="M10 7h3m-3 4h3" stroke={base} />
      <path d="M5 12c0 12 18 12 18 0M14 21v4M10 25h8" strokeWidth="2.4" />
    </g>
  </>,
);
export const Stop = draw(
  "Stop",
  <rect x="4" y="4" width="20" height="20" rx="6" fill={orange} />,
);
export const Send = draw(
  "Send",
  <path fill="currentColor" d="M2 13L25 3L18 25L13 16L19 9L11 15Z" />,
);
export const More = draw(
  "More",
  <path d="M5 9Q10 10 14 18Q17 11 23 9" strokeWidth="3" />,
);
export const Back = draw(
  "Back",
  <path d="M11 5L3 14L12 22M4 14Q21 8 25 20" strokeWidth="3" />,
);
export const Outbound = draw(
  "Outbound",
  <path d="M5 22Q8 13 22 6M9 6H22L21 19" strokeWidth="3" />,
);
export const Plans = draw(
  "Plans",
  <>
    <path fill={jade} d="M3 6L18 2L22 20L7 23Z" />
    <path fill={base} d="M9 6L25 8L22 26L6 24Z" />
    <path stroke={blue} strokeWidth="2.5" d="M12 13l8 1m-9 4 5 .6" />
  </>,
);
export const Dusk = draw(
  "Dusk",
  <>
    <path fill={blue} d="M15 3C-1 3-1 25 14 25Q22 25 25 16C16 21 9 11 15 3Z" />
    <path
      stroke="none"
      fill={orange}
      d="M22 1Q22 7 28 8Q22 8 21 15Q21 9 15 8Q21 7 22 1Z"
    />
  </>,
);
export const Dawn = draw(
  "Dawn",
  <>
    <path fill={orange} d="M5 18C4 5 24 5 23 18Z" />
    <path d="M2 18h24M7 23h11M14 2v3M4 6l2 2m18-2-2 2" strokeWidth="2.5" />
  </>,
);
export const Menu = draw(
  "Menu",
  <>
    <path
      d="M3 8q6-3 13 0t9-1M3 15q6-3 13 0t9-1M3 22q6-3 13 0"
      strokeWidth="2.6"
    />
    <circle fill={orange} stroke="none" cx="23" cy="22" r="2.6" />
  </>,
);
export const Close = draw(
  "Close",
  <path d="M6 5Q14 11 22 23M5 22Q13 12 22 6" strokeWidth="3.3" />,
);
export const Invite = draw(
  "Invite",
  <>
    <path
      d="M3 17C-2 6 14 3 14 14S-1 25 3 13M13 12C12 1 24 1 24 10"
      strokeWidth="2.6"
    />
    <path d="M21 14v11m-5-5.5h10" strokeWidth="3" />
  </>,
);
export const Edit = draw(
  "Edit",
  <>
    <path fill={orange} d="M3 24L5 16L18 3Q21 1 25 7L11 22Z" />
    <path d="M6 16l5 6m4-15 6 5M17 24h8" />
  </>,
);
export const Wallet = draw(
  "Wallet",
  <>
    <path d="M3 10Q3 7 7 6L20 2L21 9M3 10L23 9L24 24H7Q3 24 3 20Z" />
    <path fill="currentColor" d="M25 13H18C13 13 13 20 18 20H25Z" />
  </>,
);
export const Guide = draw(
  "Guide",
  <>
    <path d="M22 20C15 28 3 22 3 13S15 0 22 7Q27 12 24 16L25 23Z" />
    <path d="M14 13l-1 5" strokeWidth="3" />
    <circle cx="15" cy="8.5" r="1.7" stroke="none" fill="currentColor" />
  </>,
);
export const Leave = draw(
  "Leave",
  <path
    d="M14 4L4 6V22L14 24V20M10 14Q17 11 25 14M20 8L25 14L19 20"
    strokeWidth="2.5"
  />,
);
export const Copy = draw(
  "Copy",
  <path d="M6 18L3 5L17 2L18 6M10 8L24 9L23 25L9 24Z" strokeWidth="2.4" />,
);
export const Check = draw(
  "Check",
  <path d="M3 14L11 22Q14 12 25 5" strokeWidth="3.6" />,
);
export const Orbit = draw(
  "Orbit",
  <>
    <ellipse cx="14" cy="14" rx="12" ry="6" transform="rotate(-35 14 14)" />
    <ellipse cx="14" cy="14" rx="12" ry="6" transform="rotate(35 14 14)" />
    <circle cx="22" cy="7" r="3" fill="currentColor" />
  </>,
);
