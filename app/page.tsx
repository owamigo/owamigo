"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import {
  ArrowUp,
  Mic,
  Square,
  Utensils,
  Sun,
  Moon,
  CakeSlice,
  Popcorn,
  ChevronDown,
  Users,
  Copy,
  Check,
  ArrowLeft,
  ArrowUpRight,
  History,
  Menu,
  X,
  AudioLines,
  Pencil,
  MapPin,
  LoaderCircle,
  Wallet,
  Info,
  Share2,
  LogOut,
} from "lucide-react";
import {
  kinds,
  samples,
  naira,
  amount,
  xlm,
  type PublicPlan,
} from "../lib/plan";
import Group from "./Group";
type Data = {
  rooms: { id: string; activity: string; area: string }[];
  user: string | null;
  used: number;
  max: number;
  room: PublicPlan | null;
  contract: string | null;
  ai: boolean;
};
const choices = [Utensils, Sun, CakeSlice, Users, Popcorn, MapPin];
const urlFor = (id: string) => location.origin + "/?plan=" + id;
function Logo() {
  return (
    <svg width="43" height="42" viewBox="0 0 48 48" aria-hidden>
      <g
        stroke="var(--sky)"
        strokeWidth="5"
        fill="none"
        transform="rotate(-20 24 24)"
      >
        <ellipse cx="17" cy="24" rx="10" ry="14" />
        <ellipse cx="31" cy="24" rx="10" ry="14" />
      </g>
    </svg>
  );
}
export default function Home() {
  const [data, set] = useState<Data>(),
    [text, write] = useState(""),
    [busy, wait] = useState(""),
    [error, err] = useState(""),
    [panel, show] = useState(""),
    [listening, listen] = useState(false),
    [more, expand] = useState(false),
    [copied, copy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    box = useRef<HTMLTextAreaElement>(null),
    record = useRef<{ stop: () => void } | null>(null),
    pending = useRef(false);
  const p = data?.room;
  function navigate(id = "") {
    location.href = id ? urlFor(id) : "/";
  }
  async function api(
    action: string,
    extra: Record<string, unknown> = {},
    silent = false,
  ) {
    if (pending.current) return;
    pending.current = true;
    if (!silent) {
      wait(action);
      err("");
    }
    try {
      const id = new URLSearchParams(location.search).get("plan");
      const r = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, rev: p?.rev, ...extra }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Please try again.");
      if (action === "create") {
        history.pushState(null, "", urlFor(d.room.id));
        window.scrollTo(0, 0);
      }
      if (action === "logout") history.replaceState(null, "", "/");
      set(d);
      if (!silent) show("");
    } catch (e) {
      if (!silent)
        err(e instanceof Error ? e.message : "Please reconnect and try again.");
    } finally {
      pending.current = false;
      wait("");
    }
  }
  useEffect(() => {
    void api("get");
    const back = () => location.reload();
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    if (!p || panel || busy || ["paid", "refunded"].includes(p.state)) return;
    const t = setInterval(() => {
      if (!document.hidden) void api("get", {}, true);
    }, 7500);
    return () => clearInterval(t);
  }, [p, panel, busy]);
  useEffect(() => {
    const d = dialog.current;
    if (panel && !d?.open) d?.showModal();
    if (!panel && d?.open) d.close();
  }, [panel]);
  function open(name: string) {
    err("");
    show(name);
  }
  function voice() {
    if (listening) {
      record.current?.stop();
      return;
    }
    type Speech = {
      start: () => void;
      stop: () => void;
      lang: string;
      onresult: (e: { results: { transcript: string }[][] }) => void;
      onend: () => void;
      onerror: () => void;
    };
    const browser = window as unknown as {
      SpeechRecognition?: new () => Speech;
      webkitSpeechRecognition?: new () => Speech;
    };
    const SpeechApi =
      browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!SpeechApi) {
      err(
        "Voice input needs a compatible browser such as Chrome. You can still type your plan.",
      );
      return;
    }
    err("");
    const rec = new SpeechApi();
    record.current = rec;
    rec.lang = "en-NG";
    rec.onresult = (e) =>
      write((text + " " + e.results[0][0].transcript).trim().slice(0, 600));
    rec.onerror = () => {
      listen(false);
      err("Could not hear you. Check microphone access or type your request.");
    };
    const timer = setTimeout(() => rec.stop(), data?.user ? 120000 : 30000);
    rec.onend = () => {
      clearTimeout(timer);
      listen(false);
    };
    try {
      rec.start();
      listen(true);
    } catch {
      rec.onerror();
    }
  }
  const q = p?.q,
    b = q?.best;
  const form = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };
  const alert = error && (
    <div className="alert" role="alert">
      {error} {!data && <a href="/">Go home</a>}
    </div>
  );
  const menu = (
    <>
      <button onClick={() => open("Guide")}>How it works</button>
      <button onClick={() => open("Access")}>Pricing</button>
      <button onClick={() => open("My plans")}>
        <History size={17} />
        My plans
      </button>
      <button
        className="outline"
        onClick={() => open(data?.user ? "Account" : "Sign in")}
      >
        {data?.user || "Sign in"}
      </button>
    </>
  );
  return (
    <>
      <header>
        <a href="/" className="brand">
          <Logo />
          owamigo
        </a>
        <nav>{menu}</nav>
        <button
          className="theme"
          aria-label="Toggle light and dark theme"
          title="Toggle light and dark theme"
          onClick={() => {
            const root = document.documentElement;
            const next = root.dataset.theme === "dark" ? "light" : "dark";
            root.dataset.theme = next;
            try {
              localStorage.setItem("owamigo-theme", next);
            } catch {
              /* Keep the current page usable when storage is blocked. */
            }
          }}
        >
          <Moon size={19} className="night" aria-hidden />
          <Sun size={20} className="day" aria-hidden />
        </button>
        <button
          className="mobile"
          aria-label="Open menu"
          onClick={() => open("Menu")}
        >
          <Menu />
        </button>
      </header>
      <main>
        {!p ? (
          <section className="home">
            <Group listening={listening} />
            <h1>What are we planning?</h1>
            <p className="sub">
              Tell me the occasion, how many people and your budget in naira.
            </p>
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim().length >= 3) void api("create", { text });
              }}
            >
              <textarea
                aria-label="Describe your group outing"
                ref={box}
                placeholder="Dinner for 5 in Lagos this Friday, ₦30,000 each…"
                maxLength={600}
                value={text}
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
              />
              <div className="row">
                <button type="button" className="voice" onClick={voice}>
                  {listening ? (
                    <>
                      <Square size={15} />
                      Stop listening
                    </>
                  ) : (
                    <>
                      <Mic size={19} />
                      Use voice
                    </>
                  )}
                </button>
                <button
                  className="primary"
                  disabled={
                    !!busy || !data || listening || text.trim().length < 3
                  }
                >
                  {busy === "create" ? (
                    <>
                      <LoaderCircle className="spin" />
                      Planning…
                    </>
                  ) : (
                    <>
                      Make a plan <ArrowUp size={19} />
                    </>
                  )}
                </button>
              </div>
            </form>
            {!panel && alert}
            <div className="examples">
              {kinds.slice(0, more ? 6 : 3).map((k, i) => {
                const Icon = choices[i];
                return (
                  <button
                    key={k}
                    onClick={() => {
                      write(samples[i]);
                      box.current?.focus();
                    }}
                  >
                    <Icon size={18} />
                    {k}
                  </button>
                );
              })}
              <button
                aria-label={more ? "Fewer examples" : "More examples"}
                onClick={() => expand(!more)}
              >
                <ChevronDown
                  style={{ transform: more ? "rotate(180deg)" : "" }}
                  size={19}
                />
              </button>
            </div>
            <p className="hint">
              {data?.ai
                ? "AI planning with a local fallback. Leave personal details out."
                : "Local planner · Try an example or enter your own details."}
            </p>
          </section>
        ) : (
          q &&
          b && (
            <section className="room" key={p.id}>
              <button className="quiet" onClick={() => navigate()}>
                <ArrowLeft size={18} />
                New plan
              </button>
              <div className="row title">
                <div>
                  <h1>
                    {p.activity} in {p.area}
                  </h1>
                  <p>
                    {p.when} · {q.n} {q.n === 1 ? "person" : "people"} ·{" "}
                    {naira(p.cap)} max each
                  </p>
                </div>
                <button
                  className="primary"
                  onClick={() => open("Invite friends")}
                >
                  <Share2 size={18} /> Invite
                </button>
              </div>
              {!panel && alert}
              <div className="columns">
                <div>
                  <article>
                    <div className="row">
                      <h2>Group plan</h2>
                      {p.host &&
                        p.state === "open" &&
                        !p.members.some(
                          (m) => !m.mine && !m.demo && m.status !== "waiting",
                        ) && (
                          <button onClick={() => open("Edit plan")}>
                            <Pencil size={16} /> Edit
                          </button>
                        )}
                    </div>
                    <p>{p.note}</p>
                    <small>{p.source} · Illustrative quotes only</small>
                    {p.places?.length ? (
                      <div className="places">
                        Explore nearby{" "}
                        {p.places.map((l) => (
                          <a
                            key={l.url}
                            href={l.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {l.name}
                            <ArrowUpRight size={15} />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <a
                        className="places"
                        target="_blank"
                        rel="noreferrer"
                        href={
                          "https://www.google.com/maps/search/?api=1&query=" +
                          encodeURIComponent(p.activity + " " + p.area)
                        }
                      >
                        Explore on Maps <ArrowUpRight size={16} />
                      </a>
                    )}
                  </article>
                  <article>
                    <h2>Sample offers</h2>
                    <p>
                      Each includes a shared fee. Groups of five or more get 10%
                      off.
                    </p>
                    {q.offers.map((o) => (
                      <button
                        key={o.index}
                        className={
                          "offer " + (b.index === o.index ? "selected" : "")
                        }
                        disabled={
                          !!busy || !p.host || !o.fits || p.state !== "open"
                        }
                        onClick={() => api("select", { index: o.index })}
                      >
                        <span>
                          {o.name}
                          <small>
                            {o.fits
                              ? b.index === o.index
                                ? "Selected"
                                : "Available"
                              : "Over budget"}
                          </small>
                        </span>
                        <b>
                          {naira(o.share)}
                          <small>each</small>
                        </b>
                      </button>
                    ))}
                  </article>
                  <article>
                    <h2>Who's in?</h2>
                    {p.members.map((m, i) => (
                      <div className="person row" key={i}>
                        <span>
                          {m.name}
                          {m.mine ? " (you)" : ""}
                        </span>
                        {m.demo && p.host && p.state === "open" ? (
                          <button
                            disabled={!!busy}
                            onClick={() => api("drop", { index: i })}
                          >
                            {m.status === "in" ? "Drop out" : "Rejoin"}
                          </button>
                        ) : (
                          <small>{m.status}</small>
                        )}
                      </div>
                    ))}
                    {p.state === "open" && (
                      <div className="actions">
                        {p.host &&
                          p.members.some((m) => m.status === "waiting") && (
                            <button
                              className="outline"
                              disabled={!!busy}
                              onClick={() => api("simulate")}
                            >
                              Fill with demo guests
                            </button>
                          )}
                        {(p.members.some((m) => m.mine) ||
                          p.members.some((m) => m.status === "waiting")) && (
                          <button
                            className="primary"
                            onClick={() => open("My response")}
                          >
                            {p.members.some((m) => m.mine)
                              ? "My response"
                              : "Join plan"}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                </div>
                <div>
                  <article className="receipt">
                    <h2>Group estimate</h2>
                    <h3>{naira(b.total)}</h3>
                    <p>{b.name}</p>
                    <div className="row">
                      <span>
                        {q.n} × {naira(b.unit)}
                      </span>
                      <span>{naira(q.n * b.unit)}</span>
                    </div>
                    <div className="row">
                      <span>Shared fee</span>
                      <span>{naira(b.fixed)}</span>
                    </div>
                    <div className="row">
                      <span>Group discount</span>
                      <span>−{naira(b.discount)}</span>
                    </div>
                    <hr />
                    <div className="row">
                      <b>Up to per guest</b>
                      <b>{naira(b.share)}</b>
                    </div>
                    {!q.ready && (
                      <p>
                        {b.fits
                          ? "Waiting for responses. Invite friends or try demo guests."
                          : "No offer fits all active budgets. Update responses to continue."}
                      </p>
                    )}
                  </article>
                  <article>
                    <h2>Stellar Testnet</h2>
                    <p>
                      This rehearsal uses a sponsored deposit of{" "}
                      {xlm(amount(b.total))}. No real money or booking. The
                      deposit uses a demo scale, not an exchange rate.
                    </p>
                    {!data?.contract ? (
                      <small>
                        Testnet signer not configured. Planning stays available.
                      </small>
                    ) : (
                      <>
                        <a
                          href={
                            "https://lab.stellar.org/r/testnet/contract/" +
                            data.contract
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          Escrow contract ↗
                        </a>
                        {p.reserve && (
                          <a
                            className="tx"
                            href={
                              "https://stellar.expert/explorer/testnet/tx/" +
                              p.reserve
                            }
                            target="_blank"
                            rel="noreferrer"
                          >
                            Deposit receipt ↗
                          </a>
                        )}
                        {p.close && (
                          <a
                            className="tx"
                            href={
                              "https://stellar.expert/explorer/testnet/tx/" +
                              p.close
                            }
                            target="_blank"
                            rel="noreferrer"
                          >
                            {p.state === "paid" ? "Payment" : "Refund"} receipt
                            ↗
                          </a>
                        )}
                        {p.host && (
                          <div className="actions">
                            {p.state === "open" && (
                              <button
                                className="primary"
                                disabled={!q.ready || !!busy}
                                onClick={() => api("reserve")}
                              >
                                <Wallet size={17} />
                                Reserve test funds
                              </button>
                            )}
                            {p.state === "held" && (
                              <>
                                <button
                                  className="primary"
                                  disabled={!!busy || !q.ready}
                                  onClick={() => api("pay")}
                                >
                                  Pay demo merchant
                                </button>
                                <button
                                  className="outline"
                                  disabled={!!busy}
                                  onClick={() => api("refund")}
                                >
                                  Refund
                                </button>
                              </>
                            )}
                            {["holding", "closing"].includes(p.state) && (
                              <button
                                disabled={!!busy}
                                onClick={() => api("refresh")}
                              >
                                Check transaction
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                    {busy && <p role="status">Updating…</p>}
                  </article>
                  <article>
                    <h2>Activity</h2>
                    {p.log.map((l, i) => (
                      <p className="event" key={i}>
                        {l}
                      </p>
                    ))}
                  </article>
                </div>
              </div>
            </section>
          )
        )}
      </main>
      <footer>
        <button onClick={() => open("Guide")}>
          <Info size={16} />
          Stellar Testnet playground
        </button>
        <button onClick={() => open("Access")}>
          {data
            ? data.max -
              data.used +
              " of " +
              data.max +
              " free plans left today"
            : "Free to try"}
        </button>
      </footer>
      <dialog ref={dialog} onCancel={() => open("")}>
        <div className="row">
          <h2>{panel}</h2>
          <button aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
        </div>
        {panel === "Menu" && <div className="stack">{menu}</div>}
        {panel === "Guide" && (
          <>
            <p>
              Describe an outing in Lagos by typing or speaking. Browser
              dictation may send audio to your browser provider. Review the text
              before planning.
            </p>
            <p>
              Share a private link to collect responses and spending limits.
              Anyone with the link can see the plan and claim a seat. Only you
              can see your own limit, but prices can reveal budget ranges.
            </p>
            <p>
              Try demo guests, then drop one out to see the split change.
              Merchant quotes and discounts are examples. Confirmed Testnet
              transfers use a demo sponsor and merchant.
            </p>
            <a
              href="https://github.com/owamigo/owamigo"
              target="_blank"
              rel="noreferrer"
            >
              Source code ↗
            </a>
          </>
        )}
        {panel === "Access" && (
          <>
            <p>Guest · Free</p>
            <small>
              Two plans per day and up to 30 seconds of voice input per request.
            </small>
            <p>Free account · ₦0</p>
            <small>
              Five plans per day, access across devices and up to two minutes of
              voice input. Daily limits reset at midnight UTC. AI capacity is
              shared. Local planning works when the model is unavailable.
            </small>
            <p>
              Responding to invitations is free. No card or wallet required.
            </p>
            {!data?.user && (
              <button
                className="primary"
                onClick={() => open("Create account")}
              >
                Create free account
              </button>
            )}
          </>
        )}
        {panel === "Account" && (
          <>
            <p>Signed in as {data?.user}</p>
            <button onClick={() => api("logout")}>
              <LogOut size={18} /> Sign out
            </button>
          </>
        )}
        {["Sign in", "Create account"].includes(panel) && (
          <form
            onSubmit={(e) => {
              const f = form(e);
              void api(panel === "Sign in" ? "login" : "signup", f);
            }}
          >
            <label>
              Username
              <input
                required
                pattern="[a-zA-Z0-9_\-]{3,28}"
                name="name"
                autoComplete="username"
              />
            </label>
            <label>
              Password · 10 characters minimum
              <input
                type="password"
                name="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete={
                  panel === "Sign in" ? "current-password" : "new-password"
                }
              />
            </label>
            <p>
              Use a unique password. This demo has no password recovery. Your
              guest plans will follow you into the account.
            </p>
            <button className="primary" disabled={!!busy}>
              {panel}
            </button>
            <button
              type="button"
              onClick={() =>
                open(panel === "Sign in" ? "Create account" : "Sign in")
              }
            >
              {panel === "Sign in" ? "Create account" : "Sign in"}
            </button>
          </form>
        )}
        {panel === "My plans" &&
          (data?.rooms.length ? (
            data.rooms.map((r) => (
              <button
                className="offer"
                key={r.id}
                onClick={() => navigate(r.id)}
              >
                {r.activity} in {r.area}
                <ArrowUpRight />
              </button>
            ))
          ) : (
            <p>You haven't started any plans yet.</p>
          ))}
        {panel === "Invite friends" && p && (
          <>
            <p>
              Share this link only with your group. Anyone with it can see the
              plan and claim an open seat.
            </p>
            <input
              readOnly
              aria-label="Invite link"
              value={urlFor(p.id)}
              onFocus={(e) => e.target.select()}
            />
            <button
              className="primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(urlFor(p.id));
                  copy(true);
                  setTimeout(() => copy(false), 2500);
                } catch {
                  err("Select and copy the link above.");
                }
              }}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy link"}
            </button>
          </>
        )}
        {panel === "My response" && p && (
          <form
            onSubmit={(e) => {
              const f = form(e);
              void api("join", {
                name: f.name,
                limit: Number(f.limit),
                out: f.out === "yes",
              });
            }}
          >
            <label>
              Your display name
              <input
                name="name"
                maxLength={24}
                required
                defaultValue={p.members.find((m) => m.mine)?.name}
              />
            </label>
            <label>
              Your maximum in naira
              <input
                name="limit"
                type="number"
                required
                min={1}
                max={10000000}
                defaultValue={p.members.find((m) => m.mine)?.limit || p.cap}
              />
            </label>
            <label>
              <input type="checkbox" name="out" value="yes" /> I can't make it
            </label>
            <p>
              Your response allows any sample option within your limit. No money
              is debited.
            </p>
            <button className="primary" disabled={!!busy}>
              Save response
            </button>
          </form>
        )}
        {panel === "Edit plan" && p && (
          <form
            onSubmit={(e) => {
              const f = form(e);
              void api("edit", {
                details: { ...f, count: Number(f.count), cap: Number(f.cap) },
              });
            }}
          >
            <label>
              Occasion
              <select name="activity" defaultValue={p.activity}>
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Where
              <input
                name="area"
                required
                maxLength={64}
                defaultValue={p.area}
              />
            </label>
            <label>
              When
              <input
                name="when"
                required
                maxLength={60}
                defaultValue={p.when}
              />
            </label>
            <label>
              Guests including you
              <input
                type="number"
                min={1}
                max={20}
                name="count"
                required
                defaultValue={p.count}
              />
            </label>
            <label>
              Naira per guest
              <input
                name="cap"
                type="number"
                required
                min={1}
                max={1e7}
                defaultValue={p.cap}
              />
            </label>
            <p>This resets demo guests and quotes.</p>
            <button className="primary" disabled={!!busy}>
              Save changes
            </button>
          </form>
        )}
        {panel && alert}
      </dialog>
    </>
  );
}
