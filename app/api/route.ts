import { market } from "../../lib/rates";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plan, places } from "../../lib/agent";
import { amount, quote, spec, naira, type Plan } from "../../lib/plan";
import { codes, normalize, walletAmount } from "../../lib/money";
import {
  contract,
  enabled,
  submit,
  status,
  prepare,
  verifyEnvelope,
  broadcast,
  walletEnabled,
} from "../../lib/stellar";
export const runtime = "nodejs";
export const maxDuration = 90;
mkdirSync(".data", { recursive: true });
const db = new DatabaseSync(".data/groups.sqlite");
db.exec(`PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS drafts(hash TEXT PRIMARY KEY,room TEXT,rev INTEGER,action TEXT,address TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,owner TEXT,body TEXT,stamp INTEGER);
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt TEXT,password BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,actor TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS usage(k TEXT PRIMARY KEY,n INTEGER);`);
const token = () => randomBytes(32).toString("hex");
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
function spend(key: string, max: number) {
  if (!(max > 0)) return false;
  return !!db
    .prepare(
      "INSERT INTO usage VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 WHERE n<? RETURNING n",
    )
    .get(key, max);
}
const today = () => new Date().toISOString().slice(0, 10);
type Room = Plan & { pending?: string; charge?: number; started?: number };
function read(id: string): Room {
  const r = db.prepare("SELECT body FROM rooms WHERE id=?").get(id);
  if (!r) throw Error("Plan not found.");
  return JSON.parse(String(r.body));
}
function save(p: Room, msg: string) {
  p.log.unshift(msg);
  p.log = p.log.slice(0, 25);
  const result = db
    .prepare(
      "UPDATE rooms SET body=?,stamp=? WHERE id=? AND json_extract(body,'$.rev')=?",
    )
    .run(JSON.stringify({ ...p, rev: p.rev + 1 }), Date.now(), p.id, p.rev);
  if (!result.changes) throw Error("The group changed. Refresh and try again.");
  p.rev++;
}
function finish(p: Room, result: string) {
  if (result === "NOT_FOUND") return;
  const isHold = p.state === "holding";
  if (result === "SUCCESS") {
    if (isHold) {
      p.reserve = p.pending;
      p.state = "held";
    } else {
      p.close = p.pending;
      p.state = p.charge ? "paid" : "refunded";
    }
  } else {
    p.state = isHold ? "open" : "held";
    if (isHold) {
      delete p.payer;
      delete p.held;
    }
  }
  delete p.pending;
  save(
    p,
    result === "SUCCESS"
      ? (
          {
            held: "Test deposit confirmed.",
            paid: "Test payment confirmed. Any remainder went back to the payer.",
            refunded: "Test deposit returned.",
          } as Record<string, string>
        )[p.state]
      : "Transaction failed. You can try again.",
  );
}
const hidden = (p: Room, actor: string) => {
  const { owner, members, payer, ...rest } = p;
  return {
    ...rest,
    host: owner === actor,
    payer: owner === actor ? payer : undefined,
    walletFunded: !!payer,
    q: quote(p),
    members: members.map(({ id, limit, ...m }) => ({
      ...m,
      mine: id === actor,
      limit: id === actor ? limit : undefined,
    })),
  };
};
const account = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,28}$/),
  password: z.string().min(10).max(128),
});
const limit = z.number().int().min(1).max(1e7);
let sending = false;
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    (origin && new URL(origin).host !== req.headers.get("host")) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  let sid = req.cookies.get("owa")?.value || "";
  const existing = db
    .prepare("SELECT actor FROM sessions WHERE token=? AND expires>?")
    .get(digest(sid), Date.now());
  let actor = existing ? String(existing.actor) : "guest:" + token();
  const rotate = () => {
    db.prepare("DELETE FROM sessions WHERE token=? OR expires<?").run(
      digest(sid),
      Date.now(),
    );
    sid = token();
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      digest(sid),
      actor,
      Date.now() + 2592000000,
    );
  };
  const respond = (data: object, code = 200) => {
    const r = NextResponse.json(data, {
      status: code,
      headers: { "Cache-Control": "private, no-store" },
    });
    if (sid)
      r.cookies.set("owa", sid, {
        httpOnly: true,
        sameSite: "lax",
        secure: req.nextUrl.protocol === "https:",
        maxAge: 2592000,
        path: "/",
      });
    return r;
  };
  const fail = (error: string) => respond({ error }, 400);
  try {
    const raw = await req.text();
    if (raw.length > 5000) return fail("Request too large.");
    const b = JSON.parse(raw);
    const action = String(b.action);
    const day = today(),
      ip = digest(
        (process.env.TRUST_PROXY === "1"
          ? req.headers.get("x-real-ip")
          : null) || "local",
      );
    if (!existing) rotate();
    if (["signup", "login"].includes(action)) {
      if (!spend("auth" + ip + Math.floor(Date.now() / 60000), 10))
        return fail("Try again in one minute.");
      const a = account.parse(b);
      const u = db.prepare("SELECT * FROM users WHERE name=?").get(a.name);
      const salt = String(u?.salt || token()),
        hash = scryptSync(a.password, salt, 64);
      if (action === "signup") {
        if (u) return fail("Choose a different username.");
        db.prepare("INSERT INTO users VALUES (?,?,?)").run(a.name, salt, hash);
      } else if (!u || !timingSafeEqual(hash, u.password as Uint8Array))
        return fail("Check your username and password.");
      const old = actor;
      actor = a.name;
      rotate();
      if (old.startsWith("guest:")) {
        for (const row of db
          .prepare(
            "SELECT id FROM rooms WHERE EXISTS (SELECT 1 FROM json_each(body,'$.members') WHERE json_extract(value,'$.id')=?)",
          )
          .all(old)) {
          const p = read(String(row.id));
          if (p.members.some((m) => m.id === actor)) continue;
          if (p.owner === old) p.owner = actor;
          for (const m of p.members) if (m.id === old) m.id = actor;
          db.prepare("UPDATE rooms SET owner=?,body=? WHERE id=?").run(
            p.owner,
            JSON.stringify(p),
            p.id,
          );
        }
      }
    }
    if (action === "logout") {
      actor = "guest:" + token();
      rotate();
    }
    const guest = actor.startsWith("guest:"),
      max = guest ? 2 : 5,
      key = day + actor;
    let p: Room | undefined;
    if (action === "create") {
      const text = z.string().trim().min(3).max(600).parse(b.text);
      const currency = z.enum(codes).parse(b.currency ?? "XLM");
      const rates =
        currency !== "XLM" || /USD|NGN|dollars?|naira|[$₦]/i.test(text)
          ? await market()
          : undefined;
      let normalized;
      try {
        normalized = normalize(text, currency, rates);
      } catch (e) {
        return fail(e instanceof Error ? e.message : "Check the budget.");
      }
      if (!spend(key, max))
        return fail("Daily plan limit reached. Existing plans stay available.");
      const allow =
        !!(process.env.OWA_GEMINI_KEY || process.env.CF_AI_TOKEN) &&
        spend(
          day + "-model",
          Math.min(200, Number(process.env.AI_DAILY_LIMIT || 3)),
        );
      const { data, source } = await plan(normalized, allow);
      const id = token();
      p = {
        ...data,
        places: await places(data.area),
        owner: actor,
        id,
        rev: 1,
        state: "open",
        source,
        log: ["Compared three sample offers for " + data.count + " people."],
        members: Array.from({ length: data.count }, (_, i) => ({
          id: i ? "" : actor,
          name: i ? "Guest " + (i + 1) : "Organizer",
          limit: data.cap,
          status: i ? "waiting" : "in",
          demo: false,
        })),
      };
      db.prepare("INSERT INTO rooms VALUES(?,?,?,?)").run(
        id,
        actor,
        JSON.stringify(p),
        Date.now(),
      );
    } else if (b.id && action !== "logout") {
      p = read(z.string().length(64).parse(b.id));
      const host = actor === p.owner;
      if (!["get", "signup", "login"].includes(action)) {
        if (!host && action !== "join")
          return fail("Only the organizer can do that.");
        if (b.rev !== p.rev)
          return fail("Your plan has changed. Review the latest quote.");
        if (action === "refresh" && ["holding", "closing"].includes(p.state)) {
          if (p.pending) {
            const s = await status(p.pending);
            finish(
              p,
              s === "NOT_FOUND" && Date.now() - (p.started || 0) > 180000
                ? "FAILED"
                : s,
            );
          } else if (Date.now() - (p.started || 0) > 180000)
            finish(p, "FAILED");
        } else if (["reserve", "pay", "refund"].includes(action)) {
          const address = z
            .string()
            .regex(/^G[A-Z2-7]{55}$/)
            .optional()
            .parse(b.address);
          if (!address && (b.signed || b.prepare))
            return fail("Connect a wallet first.");
          if ((address ? !walletEnabled : !enabled) || sending)
            return fail("Testnet is unavailable or busy. Try again shortly.");
          const q = quote(p),
            hold = action === "reserve";
          if (
            (hold ? p.state !== "open" : p.state !== "held") ||
            (!q.ready && action !== "refund")
          )
            return fail("Check group approval and budget first.");
          if (!hold && address !== p.payer)
            return fail("Use the same payer as the deposit.");
          const value =
            action === "refund"
              ? 0
              : address
                ? walletAmount(q.best.total)
                : amount(q.best.total);
          const escrow = digest("owamigo:escrow:v1:" + p.id);
          const method = hold ? "reserve" : "close";
          if (!hold && value > (p.held || 0))
            return fail("Refund first. The updated quote exceeds the deposit.");
          let verified;
          if (address) {
            if (b.prepare === true) {
              if (
                !spend("prepare:" + actor + Math.floor(Date.now() / 60000), 10)
              )
                return fail("Try again in one minute.");
              try {
                const tx = await prepare(address, escrow, method, value);
                const hash = Buffer.from(tx.hash()).toString("hex");
                db.prepare("DELETE FROM drafts WHERE expires<=?").run(
                  Date.now(),
                );
                db.prepare(
                  "INSERT OR REPLACE INTO drafts VALUES(?,?,?,?,?,?)",
                ).run(hash, p.id, p.rev, action, address, Date.now() + 85000);
                return respond({
                  hash,
                  xdr: tx.toXDR(),
                  value,
                  fee: tx.fee,
                  merchant: process.env.TESTNET_MERCHANT,
                });
              } catch {
                return fail(
                  "Could not prepare the transaction. Check your Testnet balance, account and connection.",
                );
              }
            }
            const draft = db
              .prepare(
                "SELECT hash FROM drafts WHERE hash=? AND room=? AND rev=? AND action=? AND address=? AND expires>?",
              )
              .get(String(b.hash), p.id, p.rev, action, address, Date.now());
            if (!draft)
              return fail("The quote or signature expired. Review it again.");
            try {
              verified = verifyEnvelope(
                z.string().max(30000).parse(b.signed),
                String(draft.hash),
                address,
              );
            } catch {
              return fail(
                "Wallet signature or transaction does not match this quote.",
              );
            }
          }
          if (hold && !address && !spend(day + "-deposits", 50))
            return fail("Testnet deposit limit reached.");
          p.state = hold ? "holding" : "closing";
          p.started = Date.now();
          p.charge = value;
          if (hold) {
            p.held = value;
            p.payer = address;
          }
          save(p, "Sending a Testnet transaction.");
          sending = true;
          try {
            const current = p;
            const track = (hash: string) => {
              current.pending = hash;
              save(current, "Prepared a signed Testnet transaction.");
            };
            const result = verified
              ? await broadcast(verified, track)
              : await submit(escrow, method, value, track);
            finish(p, result);
          } catch {
            if (!p.pending) finish(p, "FAILED");
          } finally {
            sending = false;
          }
        } else {
          if (!["open", "held"].includes(p.state))
            return fail("This plan is locked.");
          const old = quote(p).best;
          let msg = "";
          if (action === "join") {
            let m = p.members.find((m) => m.id === actor);
            if (!m) m = p.members.find((m) => !m.id && m.status === "waiting");
            if (!m) return fail("No open seats.");
            const name = z.string().trim().min(1).max(24).parse(b.name);
            m.name = name;
            m.id = actor;
            m.status = b.out ? "out" : "in";
            m.limit = limit.parse(b.limit);
            msg = name + (b.out ? " dropped out." : " updated their budget.");
          } else if (action === "simulate") {
            for (const m of p.members)
              if (!m.id && m.status === "waiting") {
                m.status = "in";
                m.demo = true;
                m.name = "Demo " + m.name.toLowerCase();
              }
            msg = "Filled open seats with simulated guests.";
          } else if (action === "drop") {
            const m = p.members[b.index];
            if (!m?.demo) return fail("Only simulated seats can be changed.");
            m.status = m.status === "in" ? "out" : "in";
            msg =
              m.name + (m.status === "out" ? " dropped out." : " rejoined.");
          } else if (action === "select") {
            p.selected = z.number().int().min(0).max(2).parse(b.index);
            if (quote(p).best.index !== p.selected)
              return fail("This exceeds a guest limit.");
            msg = "Changed the group offer.";
          } else if (
            action === "edit" &&
            p.state === "open" &&
            !p.members.some((m) => m.id && m.id !== actor)
          ) {
            const v = spec.parse({
              ...b.details,
              note: "Updated by the organizer.",
            });
            Object.assign(p, v);
            p.selected = undefined;
            p.places = await places(v.area);
            p.members = Array.from({ length: v.count }, (_, i) => ({
              id: i ? "" : actor,
              name: i ? "Guest " + (i + 1) : "Organizer",
              limit: v.cap,
              status: i ? "waiting" : "in",
              demo: false,
            }));
            msg = "Reopened invitations with updated details.";
          } else return fail("Cannot change that detail now.");
          const now = quote(p).best;
          save(
            p,
            msg +
              " " +
              (!now.fits
                ? "No offer fits every budget."
                : (old.index !== now.index
                    ? "Switched to " + now.name + ". "
                    : "") +
                  naira(now.share) +
                  " per person."),
          );
        }
      }
    }
    const rooms = db
      .prepare(
        "SELECT id,json_extract(body,'$.activity') AS activity,json_extract(body,'$.area') AS area FROM rooms WHERE owner=? ORDER BY stamp DESC LIMIT 30",
      )
      .all(actor);
    return respond({
      user: guest ? null : actor,
      max,
      used: Number(
        db.prepare("SELECT n FROM usage WHERE k=?").get(key)?.n || 0,
      ),
      rooms,
      room: p ? hidden(p, actor) : null,
      contract: walletEnabled ? contract : null,
      sponsored: enabled,
      ai: !!(process.env.OWA_GEMINI_KEY || process.env.CF_AI_TOKEN),
    });
  } catch (e) {
    return fail(
      e instanceof Error &&
        [
          "Plan not found.",
          "The group changed. Refresh and try again.",
        ].includes(e.message)
        ? e.message
        : "Check your details and try again.",
    );
  }
}
