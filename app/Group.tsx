"use client";
import { memo } from "react";
// Each strand is an offset ellipse. Their intersections form a woven voice print.
function Face({
  x,
  y,
  r,
  color,
  angle,
  index,
}: {
  x: number;
  y: number;
  r: number;
  color: string;
  angle: number;
  index: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${r / 100})`}>
      <g className="face" style={{ animationDelay: index * 70 + "ms" }}>
        <circle r="93" fill="var(--ink)" />
        {Array.from({ length: 54 }, (_, i) => (
          <ellipse
            key={i}
            rx={94 + Math.sin(i * 0.18) * 5}
            ry={63 + Math.cos(i * 0.1) * 6}
            cx={10 * Math.sin(i * 0.12)}
            cy={6 * Math.sin(i * 0.27)}
            transform={`rotate(${i * 3.4})`}
            fill="none"
            stroke={color}
            strokeWidth="1.35"
          />
        ))}
        <g fill={color}>
          <ellipse cx={-16} cy={-4} rx="6.5" ry="17" />
          <ellipse cx="16" cy={-4} rx="6.5" ry="17" />
        </g>
        <path
          d="M-18 24 Q0 41 18 24"
          stroke={color}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
export default memo(function Group({ listening }: { listening: boolean }) {
  return (
    <svg
      viewBox="0 0 500 218"
      aria-hidden="true"
      className={"group " + (listening ? "listening" : "")}
    >
      <path
        d="M59 69q-22-21-34-18m38 6-9-25m378 13 16-19m-7 34 26-8"
        stroke="var(--sky)"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <Face x={131} y={128} angle={-19} color="var(--sea)" r={76} index={1} />
      <Face x={367} y={128} angle={19} color="var(--citrus)" r={76} index={2} />
      <Face x={249} y={109} angle={-5} color="var(--sky)" r={98} index={0} />
      <path
        d="M112 7q0 22 20 22-20 0-20 22 0-22-20-22 20 0 20-22M452 145q0 19 17 19-17 0-17 19 0-19-17-19 17 0 17-19"
        fill="var(--citrus)"
      />
    </svg>
  );
});
