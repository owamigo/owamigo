export type Rates = {
  USD: number;
  NGN: number;
  at: number;
  provider: "CoinGecko" | "Coinbase";
};
export const maxAge = 5 * 60_000;
export function valid(q: Rates | undefined, now = Date.now()): q is Rates {
  return (
    !!q &&
    [q.USD, q.NGN].every((n) => Number.isFinite(n) && n >= 1e-8 && n < 1e7) &&
    Number.isFinite(q.at) &&
    q.at <= now + 30000 &&
    now - q.at < maxAge
  );
}
export async function quoteFromMarket(
  request: typeof fetch = fetch,
): Promise<Rates | undefined> {
  for (const provider of ["CoinGecko", "Coinbase"] as const) {
    try {
      const primary = provider === "CoinGecko";
      const res = await request(
        primary
          ? "https://api.coingecko.com/api/v3/simple/price?ids=stellar&vs_currencies=usd,ngn&include_last_updated_at=true"
          : "https://api.coinbase.com/v2/exchange-rates?currency=XLM",
        { cache: "no-store", signal: AbortSignal.timeout(4200) },
      );
      if (!res.ok) continue;
      const d = await res.json();
      if (!primary && d.data?.currency !== "XLM") continue;
      const q = primary
        ? {
            provider,
            USD: d.stellar.usd,
            NGN: d.stellar.ngn,
            at: d.stellar.last_updated_at * 1000,
          }
        : {
            provider,
            USD: Number(d.data.rates.USD),
            NGN: Number(d.data.rates.NGN),
            at: Date.parse(res.headers.get("date") || ""),
          };
      if (valid(q)) return q;
    } catch {
      continue;
    }
  }
}
let cached: Rates | undefined,
  next = 0,
  pending: Promise<Rates | undefined> | undefined;
export async function market() {
  if (Date.now() >= next && !pending) {
    pending = quoteFromMarket()
      .then((q) => {
        if (q) cached = q;
        next = Date.now() + (q ? 60000 : 15000);
        return cached;
      })
      .finally(() => {
        pending = undefined;
      });
  }
  const q = await (pending ?? cached);
  return valid(q) ? q : undefined;
}
