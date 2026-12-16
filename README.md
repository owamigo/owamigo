# Owamigo

A group planner for the moment someone says “I’m out” after everyone else has agreed on a price.

Describe a plan by text or voice. Owamigo turns it into an itinerary, checks three sample offers against the group's spending limits and revises the split as people respond. The organizer can try a refundable deposit on Stellar Testnet. Guests need no account, wallet or API key.

## Try the dinner

1. Choose **Dinner** and **Make a plan**. Check the date, location and budget before inviting friends.
2. Open **Invite** in a second browser profile and set a guest's maximum to ₦26,000. Choose **Fill with demo guests** in the organizer's window.
3. Five diners qualify for 10% off. The estimate is ₦126,000, or ₦25,200 each. With Testnet configured, reserve the test funds now.
4. Drop one simulated guest. The original table loses its discount and exceeds the budget. Owamigo switches to a ₦82,000 option at ₦20,500 each.
5. Settle the revised amount and return the change, or refund the entire deposit. Follow the links in the plan to inspect the transactions.

Offers are fixtures. Nearby links are landmarks from Wikipedia in supported Lagos areas. There is no merchant reservation, live price feed, exchange rate or real payment.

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

### Optional Stellar Testnet

Create a disposable funded Testnet account with the Stellar CLI using `stellar keys generate owademo --network testnet --fund`. Store its secret only in `TESTNET_SECRET` in the ignored local environment file. Keep the example contract and merchant addresses or use your own Testnet deployment. Never reuse a mainnet key.

One server sponsor signs for the demo. A deposit uses one stroop per ₦100 of illustrative cost, rounded up. Participants do not contribute funds. The contract binds a cap and recipient to a payer and an opaque ID. A single close sends the charge to the recipient and any change to the payer. After 24 hours anyone can trigger a full refund to that payer. Expiry does not initiate a transaction automatically.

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
- `lib/agent.ts` interprets prompts. `lib/plan.ts` compares offers and checks budget constraints. `lib/stellar.ts` signs and tracks Testnet transactions. The Rust contract lives in `contract/`.
- Treat invite URLs as private. Anyone with the link can see the plan and claim an open seat. Individual limits are stored on the server and omitted from other guests' responses. Offer eligibility can still reveal a range.
- This is a prototype. Before public hosting, add abuse protection, recovery and deletion flows, persistent transaction reconciliation, and a retention policy. Before real payments, require independent review of the contract, custody and authorization design.

Contributions should include a reproducible test. Keep secrets and local databases out of patches. Code is MIT licensed. Space Grotesk and Manrope use the SIL Open Font License. Lucide icons use the ISC license.
