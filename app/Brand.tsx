"use client";
import { Dusk, Dawn } from "./Icons";
export function Logo() {
  return (
    <svg width="43" height="42" viewBox="0 0 48 48" aria-hidden>
      <g
        stroke="var(--sky)"
        strokeWidth="5"
        fill="none"
        transform="rotate(-20 24 24)"
      >
        <ellipse cx="17" cy="24" rx="10" ry="14" />
        <ellipse cx="31" cy="24" rx="10" ry="14" />
      </g>
    </svg>
  );
}
export function Theme() {
  return (
    <button
      className="theme"
      aria-label="Toggle light and dark theme"
      title="Toggle light and dark theme"
      onClick={() => {
        const root = document.documentElement;
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        root.dataset.theme = next;
        try {
          localStorage.setItem("owamigo-theme", next);
        } catch {
          /* Keep the current page usable when storage is blocked. */
        }
      }}
    >
      <Dusk size={23} className="night" aria-hidden />
      <Dawn size={23} className="day" aria-hidden />
    </button>
  );
}
