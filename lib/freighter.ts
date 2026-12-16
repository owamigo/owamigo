const passphrase = "Test SDF Network ; September 2015";
async function extension() {
  const f = await import("@stellar/freighter-api");
  if (!(await f.isConnected()).isConnected)
    throw Error(
      "Freighter was not detected. Install or unlock the extension and try again.",
    );
  return f;
}
export async function connect() {
  const f = await extension();
  const access = await f.requestAccess();
  if (access.error || !access.address)
    throw Error("Wallet connection cancelled. You can keep planning.");
  if ((await f.getNetwork()).networkPassphrase !== passphrase)
    throw Error("Switch Freighter to Stellar Testnet and reconnect.");
  return access.address;
}
export async function sign(xdr: string, address: string) {
  const f = await extension();
  if (
    (await f.getNetwork()).networkPassphrase !== passphrase ||
    (await f.getAddress()).address !== address
  )
    throw Error("Select the connected Testnet account in Freighter.");
  const result = await f.signTransaction(xdr, {
    networkPassphrase: passphrase,
    address,
  });
  if (result.error || !result.signedTxXdr || result.signerAddress !== address)
    throw Error(
      "Signature cancelled or account changed. Nothing was submitted.",
    );
  return result.signedTxXdr;
}
