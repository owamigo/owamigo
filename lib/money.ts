// Fixed sample catalogue. Keeping integer units preserves existing plans.
export const units = { XLM: 400, USD: 1600, NGN: 1 } as const;
export type Currency = keyof typeof units;
export const codes = Object.keys(units) as Currency[];
export function price(value: number, currency: Currency) {
  const n = (value / units[currency]).toLocaleString("en-US", {
    minimumFractionDigits: currency === "USD" ? 2 : 0,
    maximumFractionDigits: currency === "USD" ? 2 : currency === "XLM" ? 4 : 0,
  });
  return currency === "XLM"
    ? n + " XLM"
    : currency === "USD"
      ? "$" + n
      : "₦" + n;
}
export function toUnits(value: string, currency: Currency) {
  if (!/^\d{1,9}(?:\.\d{1,7})?$/.test(value)) return 0;
  const [whole, frac = ""] = value.split(".");
  return Number(
    (BigInt(whole + frac.padEnd(7, "0")) * BigInt(units[currency])) / 10000000n,
  );
}
export const walletAmount = (value: number) => value * 25000;
export function displayText(text: string, currency: Currency) {
  return text.replace(/₦([\d,]*\d)/g, (_, v) =>
    price(Number(v.replaceAll(",", "")), currency),
  );
}
export function normalize(text: string, currency: Currency) {
  const pattern =
    /(USD|NGN|XLM|\$|₦)\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b)?|(\d[\d,]*(?:\.\d+)?)\s*(k\b)?\s*(USD|NGN|XLM|dollars?|naira|lumens?)\b/gi;
  const convert = (n: string, k: string, c: string) => {
    const code = /^(usd|dollar|\$)/i.test(c)
      ? "USD"
      : /^(xlm|lumen)/i.test(c)
        ? "XLM"
        : "NGN";
    const v = toUnits(n.replaceAll(",", ""), code) * (k ? 1000 : 1);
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
