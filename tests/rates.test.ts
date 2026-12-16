import assert from "node:assert/strict";
import { test } from "node:test";
import { quoteFromMarket, valid, maxAge } from "../lib/rates";
import { normalize, price, toUnits } from "../lib/money";
test("reject old or malformed data and fall back to a fresh XLM pair", async () => {
  const calls: string[] = [];
  const q = await quoteFromMarket(async (url) => {
    calls.push(String(url));
    return calls.length === 1
      ? Response.json({ stellar: { usd: 3, ngn: 300, last_updated_at: 1 } })
      : Response.json(
          { data: { currency: "XLM", rates: { USD: "0.12", NGN: "170.45" } } },
          { headers: { date: new Date().toUTCString() } },
        );
  });
  assert.ok(q);
  assert.equal(calls.length, 2);
  assert.equal(price(400, "USD", q), "$0.12");
  assert.equal(price(400, "NGN", q), "₦170.45");
  assert.equal(toUnits("170.45", "NGN", q), 400);
  assert.equal(valid({ ...q, USD: 0 }), false);
  assert.equal(valid({ ...q, at: Date.now() - maxAge }), false);
  assert.equal(normalize("$12 each", "NGN", q).trim(), "₦40000 each");
});
test("outage never invents a fiat conversion", async () => {
  assert.equal(await quoteFromMarket(async () => Response.json({})), undefined);
  assert.throws(() => normalize("Dinner under $100", "XLM"));
  assert.equal(price(400, "XLM"), "1 XLM");
});
