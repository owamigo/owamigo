import { randomBytes } from "node:crypto";
import { submit, enabled } from "../lib/stellar";
import { plan } from "../lib/agent";
import { samples } from "../lib/plan";
import assert from "node:assert/strict";
async function main() {
  if (process.argv.includes("--ai")) {
    const r = await plan(samples[0], true);
    console.log(r);
    assert.notEqual(r.source, "Local rules");
    return;
  }
  assert.ok(enabled);
  for (const value of [800, 0]) {
    const id = randomBytes(32).toString("hex");
    const send = (amount: number, hold = false) =>
      submit(id, hold ? "reserve" : "close", amount, (h) =>
        console.log(id, amount, h),
      );
    assert.equal(await send(1000, true), "SUCCESS");
    await assert.rejects(send(1100), /simulation|contract|HostError/i);
    assert.equal(await send(value), "SUCCESS");
    await assert.rejects(send(0), /simulation|contract|HostError/i);
  }
  console.log("Settlement, change, full refund, cap and replay checks passed");
}
main().catch((e) => {
  console.error(e.message?.slice(0, 350));
  process.exitCode = 1;
});
