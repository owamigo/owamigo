const passphrase = "Test SDF Network ; September 2015";
async function extension() {
  const f = await import("@stellar/freighter-api");
  if (
    !(await f.isConnected()).isConnected &&
    !(await f.isConnected()).isConnected
  )
    throw Error(
      "Varial was not detected. Check extension access for this site, then refresh the page.",
    );
  return f;
}
async function requireTestnet(f: Awaited<ReturnType<typeof extension>>) {
  const network = await f.getNetwork();
  if (network.error || !network.networkPassphrase)
    throw Error(
      "Varial did not return network details. Unlock the wallet and reconnect.",
    );
  if (network.networkPassphrase !== passphrase) {
    const name =
      network.networkPassphrase ===
      "Public Global Stellar Network ; September 2015"
        ? "Stellar Mainnet"
        : "a different network";
    throw Error(
      "Varial reports " + name + ". Switch to Stellar Testnet and reconnect.",
    );
  }
}
export async function connect() {
  const f = await extension();
  const access = await f.requestAccess();
  if (access.error || !access.address)
    throw Error("Wallet connection cancelled. You can keep planning.");
  await requireTestnet(f);
  return access.address;
}
export async function sign(xdr: string, address: string) {
  const f = await extension();
  await requireTestnet(f);
  if ((await f.getAddress()).address !== address)
    throw Error("Select the connected Testnet account in Varial.");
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
