import {
  Keypair,
  Networks,
  Contract,
  Address,
  nativeToScVal,
  rpc,
  Transaction,
  TransactionBuilder,
  StrKey,
} from "@stellar/stellar-sdk";
import { setTimeout as delay } from "node:timers/promises";
export const contract = process.env.TESTNET_CONTRACT;
export const enabled = Boolean(
  contract && process.env.TESTNET_SECRET && process.env.TESTNET_MERCHANT,
);
const server = new rpc.Server("https://soroban-testnet.stellar.org", {
  timeout: 15000,
});
export const walletEnabled = Boolean(contract && process.env.TESTNET_MERCHANT);
export async function prepare(
  address: string,
  id: string,
  method: "reserve" | "close",
  value: number,
) {
  if (
    !walletEnabled ||
    !StrKey.isValidEd25519PublicKey(address) ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 5000000000000
  )
    throw Error("Invalid Testnet request");

  const account = await server.getAccount(address);
  const args = [
    new Address(address).toScVal(),
    nativeToScVal(Buffer.from(id, "hex"), { type: "bytes" }),
  ];
  if (method === "reserve")
    args.push(new Address(process.env.TESTNET_MERCHANT!).toScVal());
  args.push(nativeToScVal(BigInt(value), { type: "i128" }));
  const tx = new TransactionBuilder(account, {
    fee: "10000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(new Contract(contract!).call(method, ...args))
    .setTimeout(90)
    .build();
  return server.prepareTransaction(tx);
}
export function verifyEnvelope(
  signed: string,
  expected: string,
  address: string,
) {
  const tx = new Transaction(signed, Networks.TESTNET);
  const sig = tx.signatures[0];
  if (
    tx.source !== address ||
    tx.signatures.length !== 1 ||
    !sig ||
    Buffer.from(tx.hash()).toString("hex") !== expected ||
    !Keypair.fromPublicKey(address).verify(tx.hash(), sig.signature)
  )
    throw Error("Unexpected wallet transaction");
  return tx;
}
export async function submit(
  id: string,
  method: "reserve" | "close",
  value: number,
  onHash: (hash: string) => void,
) {
  if (!enabled || value > 2000000) throw Error("Sponsor unavailable");
  const key = Keypair.fromSecret(process.env.TESTNET_SECRET!);
  const prepared = await prepare(key.publicKey(), id, method, value);
  prepared.sign(key);
  return broadcast(prepared, onHash);
}
export async function broadcast(
  prepared: Transaction,
  onHash: (hash: string) => void,
) {
  const hash = Buffer.from(prepared.hash()).toString("hex");
  onHash(hash);
  const send = await server.sendTransaction(prepared);
  if (send.status === "ERROR") return "FAILED";
  for (let i = 0; i < 14; i++) {
    await delay(1400);
    const state = await status(hash);
    if (state !== "NOT_FOUND") return state;
  }
  return "NOT_FOUND";
}
export async function status(hash: string) {
  return (await server.getTransaction(hash)).status;
}
