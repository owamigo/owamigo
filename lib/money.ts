import { type Rates } from "./rates";
// XLM stays fixed. Each catalogue unit is 25,000 stroops.
export const codes = ["XLM", "USD", "NGN"] as const;
export type Currency = (typeof codes)[number];
export function rate(c: Currency, q?: Rates | null) {
  if (c === "XLM") return 1;
  if (!q) throw Error("Live rates unavailable. Please use XLM.");
  return q[c];
}
export function price(value: number, currency: Currency, q?: Rates | null) {
  const n = ((value * rate(currency, q)) / 400).toLocaleString("en-US", {
    minimumFractionDigits: currency === "XLM" ? 0 : 2,
    maximumFractionDigits: currency === "XLM" ? 4 : 2,
  });
  return currency === "XLM"
    ? n + " XLM"
    : currency === "USD"
      ? "$" + n
      : "₦" + n;
}
export function toUnits(value: string, currency: Currency, q?: Rates | null) {
  if (!/^\d{1,9}(?:\.\d{1,8})?$/.test(value)) return 0;
  const raw = (Number(value) * 400) / rate(currency, q);
  return Math.floor(raw + Number.EPSILON * raw);
}
export const walletAmount = (value: number) => value * 25000;
export function displayText(
  text: string,
  currency: Currency,
  q?: Rates | null,
) {
  return text.replace(/₦([\d,]*\d)/g, (_, v) =>
    price(Number(v.replaceAll(",", "")), currency, q),
  );
}
export function normalize(text: string, currency: Currency, q?: Rates | null) {
  const pattern =
    /(USD|NGN|XLM|\$|₦)\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b)?|(\d[\d,]*(?:\.\d+)?)\s*(k\b)?\s*(USD|NGN|XLM|dollars?|naira|lumens?)\b/gi;
  const convert = (n: string, k: string, c: string) => {
    const code = /^(usd|dollar|\$)/i.test(c)
      ? "USD"
      : /^(xlm|lumen)/i.test(c)
        ? "XLM"
        : "NGN";
    const v = toUnits(
      String(Number(n.replaceAll(",", "")) * (k ? 1000 : 1)),
      code,
      q,
    );
    if (v < 1 || v > 200000000) throw Error("Invalid budget");
    return "₦" + v;
  };
  if (pattern.test(text))
    return text.replace(
      pattern,
      (_, before, n, k, m, j, after) =>
        convert(n || m, k || j, before || after) + " ",
    );
  return text.replace(
    /\b(?:budget(?: of)?|under|below|spend|up to)\s+(\d[\d,]*(?:\.\d+)?)(k\b)?|\b(\d[\d,]*(?:\.\d+)?)(k\b)?(?=\s+(?:each|total|per person|per head)\b)/gi,
    (_, n, k, m, j) => convert(n || m, k || j, currency),
  );
}
