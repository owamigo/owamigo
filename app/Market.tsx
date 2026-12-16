"use client";
import { useEffect, useState } from "react";
import { valid, type Rates } from "../lib/rates";
export function useMarket() {
  const [quote, set] = useState<Rates | null>();
  useEffect(() => {
    let stop = false;
    async function load() {
      try {
        const r = await fetch("/api/rates", {
          cache: "no-store",
          signal: AbortSignal.timeout(11000),
        });
        const { rates } = await r.json();
        if (!stop)
          set((prev) =>
            valid(rates) ? rates : prev && valid(prev) ? prev : null,
          );
      } catch {
        if (!stop) set((prev) => (prev && valid(prev) ? prev : null));
      }
    }
    void load();
    const poll = setInterval(load, 60000);
    const expiry = setInterval(
      () => set((prev) => (prev && !valid(prev) ? null : prev)),
      5000,
    );
    return () => {
      stop = true;
      clearInterval(poll);
      clearInterval(expiry);
    };
  }, []);
  return quote;
}
export function MarketLine({ quote: q }: { quote?: Rates | null }) {
  return (
    <small className="rates">
      {q === undefined ? (
        "Fetching XLM prices…"
      ) : !q ? (
        "Live rates unavailable · XLM only"
      ) : (
        <>
          1 XLM = ${q.USD.toFixed(5)} · ₦
          {q.NGN.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}{" "}
          ·{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href={
              q.provider === "CoinGecko"
                ? "https://www.coingecko.com/en/coins/stellar"
                : "https://www.coinbase.com/price/stellar"
            }
          >
            {q.provider}
          </a>{" "}
          ·{" "}
          {new Date(q.at).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </>
      )}
    </small>
  );
}
