import { test } from "node:test";
import assert from "node:assert/strict";
import { price, normalize, toUnits, walletAmount } from "../lib/money";
import { parseLocal } from "../lib/plan";
import {
  Keypair,
  Networks,
  TransactionBuilder,
  Operation,
  Account,
} from "@stellar/stellar-sdk";
import { verifyEnvelope } from "../lib/stellar";
const q = {
  USD: 0.25,
  NGN: 400,
  at: Date.now(),
  provider: "CoinGecko",
} as const;
test("explicit and selected budgets agree across currencies", () => {
  for (const input of [
    "70 XLM",
    "$17.50",
    "17.50 USD",
    "NGN 28000",
    "₦28,000",
    "70",
  ])
    assert.equal(
      parseLocal(
        normalize("Dinner for 5 in Lisbon, " + input + " each", "XLM", q),
      ).cap,
      28000,
    );
  assert.equal(
    parseLocal(normalize("Dinner for 5 under 87.50 total", "USD", q)).cap,
    28000,
  );
  assert.equal(price(126000, "XLM"), "315 XLM");
  assert.equal(walletAmount(126000), 3150000000);
  assert.equal(toUnits("0.009", "USD", q), 14);
});
test("accept only the exact Testnet transaction signed by the proposed wallet", () => {
  const wallet = Keypair.random();
  const tx = new TransactionBuilder(new Account(wallet.publicKey(), "0"), {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.manageData({ name: "test", value: "test" }))
    .setTimeout(60)
    .build();
  const hash = Buffer.from(tx.hash()).toString("hex");
  assert.throws(() => verifyEnvelope(tx.toXDR(), hash, wallet.publicKey()));
  tx.sign(wallet);
  assert.equal(
    verifyEnvelope(tx.toXDR(), hash, wallet.publicKey()).source,
    wallet.publicKey(),
  );
  assert.throws(() =>
    verifyEnvelope(tx.toXDR(), "0".repeat(64), wallet.publicKey()),
  );
  assert.throws(() =>
    verifyEnvelope(tx.toXDR(), hash, Keypair.random().publicKey()),
  );
});
