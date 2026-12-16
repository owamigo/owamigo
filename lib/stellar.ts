import {
  Keypair,
  Networks,
  Contract,
  Address,
  nativeToScVal,
  rpc,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { setTimeout as delay } from "node:timers/promises";
export const contract = process.env.TESTNET_CONTRACT;
export const enabled = Boolean(
  contract && process.env.TESTNET_SECRET && process.env.TESTNET_MERCHANT,
);
const server = new rpc.Server("https://soroban-testnet.stellar.org", {
  timeout: 15000,
});
export async function submit(
  id: string,
  method: "reserve" | "close",
  value: number,
  onHash: (hash: string) => void,
) {
  if (!enabled || !Number.isSafeInteger(value) || value < 0 || value > 2000000)
    throw Error("Invalid Testnet request");
  const key = Keypair.fromSecret(process.env.TESTNET_SECRET!);
  const account = await server.getAccount(key.publicKey());
  const args = [
    new Address(key.publicKey()).toScVal(),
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
  const prepared = await server.prepareTransaction(tx);
  prepared.sign(key);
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
