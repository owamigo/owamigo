# Owamigo

A group planner for the moment someone says “I’m out” after everyone else has agreed on a price.

Describe a plan by text or voice. Owamigo turns it into an itinerary, checks three sample offers against the group's spending limits and revises the split as people respond. The organizer can try a refundable deposit on Stellar Testnet. Guests need no account, wallet or API key.

## Try the dinner

1. Open the planner at `/plan`. Choose **Dinner** and **Make a plan**. Check the date, location and budget before inviting friends.
2. Open **Invite** in a second browser profile and set a guest's maximum to 65 XLM. Choose **Fill with demo guests** in the organizer's window.
3. Five diners qualify for 10% off. The estimate is 315 XLM, or 63 XLM each. With Testnet configured, reserve the test funds now.
4. Drop one simulated guest. The original table loses its discount and exceeds the budget. Owamigo switches to a 205 XLM option at 51.25 XLM each.
5. Settle the revised amount and return the change, or refund the entire deposit. Follow the links in the plan to inspect the transactions.

Offers are fixtures. Nearby links are landmarks from Wikipedia in supported Lagos areas. Merchant offers are illustrative. No actual reservation or real-money payment occurs.

## Run locally

Use Node 24 and npm. The core planner works without credentials.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Guests can create two plans per UTC day. A free username and password account gets five and can reopen plans across devices. Voice input uses browser speech recognition where supported and may send audio to the browser provider. Limits are 30 seconds for guests and two minutes for accounts. Invitations are free. There is no paid checkout.

### Optional AI

Copy `.env.example` to `.env.local`. Supply either `OWA_GEMINI_KEY` or both `CF_ACCOUNT_ID` and `CF_AI_TOKEN` for Workers AI, which takes precedence. Restart the server. The selected provider receives the outing prompt. Keep personal details out of it. The server validates the structured response and uses local rules when the provider is absent, unavailable, over quota or returns invalid data. Check the source shown in the plan.

`AI_DAILY_LIMIT` defaults to three attempts across the installation per UTC day. Set it to zero to disable calls. Providers may charge the operator. The model interprets the request and suggests an itinerary. TypeScript calculates all quotes and checks approvals. Only the organizer can initiate a deposit or settlement in the app.

### Currencies and wallet signing

XLM is the default. Choose USD or NGN next to the microphone or on the estimate. The preference stays in this browser and guests can choose independently. The planner and the interactive dinner at `/` read `/api/rates` every minute. The server checks [CoinGecko](https://docs.coingecko.com/reference/simple-price) for XLM in both currencies, falling back to Coinbase exchange rates for XLM. The displayed time comes from the market update on CoinGecko or the HTTP response date on Coinbase. If both fail, quotes expire after five minutes and XLM remains available.

These are indicative market prices for XLM. No fiat conversion takes place. Testnet funds have no cash value. Prices and accepted limits stay fixed in XLM as rates change. Each internal unit represents 25,000 stroops. New limits round down to a whole unit. A budget edit keeps the same rate while the form is open and expires with the quote. The final wallet review always uses Testnet XLM.

Copy `.env.example` to `.env.local` for the public Testnet contract and demo merchant settings. Restart the server. For wallet mode leave `TESTNET_SECRET` empty.

1. Choose **Sign in** and **Create account** to save plans across devices, or stay a guest.
2. In [Freighter](https://www.freighter.app/), select a funded Stellar Testnet account. Choose **Connect wallet** in the header or mobile menu. This selects a public address for the tab. A wallet connection alone does not authenticate an account.
3. Get all responses or fill open seats with demo guests. Select **Review deposit**. Check the wallet, amount, contract, merchant and fee limit before signing. The app never asks for wallet secrets.
4. Use the original account for **Pay demo merchant** or **Refund**. Each action requires a separate signature. A lower final quote returns the change. The review expires after 85 seconds. Refresh and retry if the group changes.

The server prepares a Testnet transaction, stores its hash against the room revision, action and account, and checks the returned envelope and signature before broadcasting. Only single-signature accounts are supported. A confirmed transaction links to its explorer receipt. The contract does not collect individual contributions from each guest.

### Optional wallet-free Testnet demo

Create a disposable funded Testnet account with the Stellar CLI using `stellar keys generate owademo --network testnet --fund`. Store its secret only in `TESTNET_SECRET` in the ignored local environment file. Keep the example contract and merchant addresses or use your own Testnet deployment. Never reuse a mainnet key.

In wallet-free mode the server sponsor signs. A sponsored deposit uses one stroop per ₦100 of illustrative cost, rounded up. Participants do not contribute funds. The contract binds a cap and recipient to a payer and an opaque ID. A single close sends the charge to the recipient and any change to the payer. After 24 hours anyone can trigger a full refund to that payer. Expiry does not initiate a transaction automatically.

[Contract deployment](https://stellar.expert/explorer/testnet/tx/a44be5d68242a2e3cc28a196c744773a2d888c5ad99dd9cd115a958cde323141) · [Deposit](https://stellar.expert/explorer/testnet/tx/01923dd3b32de4c94aba258233daf1ae58cc03e69a55003ef052859b875cfd60) · [Settlement with change](https://stellar.expert/explorer/testnet/tx/45db7c1515eacf38f8c69e691bee689628c63677656044a8f39d18887d73455c) · [Full refund](https://stellar.expert/explorer/testnet/tx/ce16a434b2096c83d4a542b22c5c28dfd462f83cff07fdc8dac367b23a67a955)

Testnet resets can invalidate addresses and history. To rebuild use `rustup target add wasm32v1-none` and run `stellar contract build` inside `contract/`. Deploy the WASM with the Testnet native asset contract as the constructor's asset argument.

## Verification

```sh
npm run check
npm test
npm run build
npm start -- -p 3417
```

In another terminal run `npm run qa` with Chrome installed and provider keys disabled. CI uses Chromium. The browser tests exercise keyboard controls, a separate invitee, account migration, repricing and seven viewport widths.

Run `node --env-file=.env.local --import tsx scripts/check.ts` to submit Testnet transactions and verify settlement, full refund, overcharge rejection and duplicate close rejection. Adding `--ai` instead makes a single provider request outside the app quota.

## Architecture and limits

- `app/` contains the Next.js interface and API. Run a single Node server with a persistent writable `.data/` directory for SQLite. Sessions use HTTP-only cookies. Passwords use scrypt. Guest access depends on the browser cookie.
- `lib/agent.ts` interprets prompts. `lib/plan.ts` compares offers and checks budget constraints. `lib/stellar.ts` prepares and tracks Testnet transactions. `lib/freighter.ts` handles the browser wallet. The Rust contract lives in `contract/`.
- Treat invite URLs as private. Anyone with the link can see the plan and claim an open seat. Individual limits are stored on the server and omitted from other guests' responses. Offer eligibility can still reveal a range.
- This is a prototype. Before public hosting, add abuse protection, recovery and deletion flows, persistent transaction reconciliation, and a retention policy. Before real payments, require independent review of the contract, custody and authorization design.

Contributions should include a reproducible test. Keep secrets and local databases out of patches. Code is MIT licensed. Space Grotesk and Manrope use the SIL Open Font License. The original SVG illustrations and interface icons live in `app/Group.tsx` and `app/Icons.tsx`.
