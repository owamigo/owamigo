"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import {
  Send,
  Voice,
  Stop,
  Dinner,
  Beach,
  Birthday,
  Cinema,
  More,
  Lunch,
  Copy,
  Check,
  Back,
  Outbound,
  Plans,
  Menu,
  Close,
  Edit,
  Picnic,
  Orbit,
  Wallet,
  Guide,
  Invite,
  Leave,
} from "./Icons";
import { kinds, samples, amount, xlm, type PublicPlan } from "../lib/plan";
import {
  codes,
  price,
  rate,
  displayText,
  toUnits,
  walletAmount,
  type Currency,
} from "../lib/money";
import { connect, sign } from "../lib/freighter";
import { MarketLine, useMarket } from "./Market";
import Group from "./Group";
type Data = {
  rooms: { id: string; activity: string; area: string }[];
  user: string | null;
  used: number;
  max: number;
  room: PublicPlan | null;
  contract: string | null;
  ai: boolean;
  sponsored: boolean;
};
const choices = [Dinner, Beach, Birthday, Lunch, Cinema, Picnic];
const urlFor = (id: string) => location.origin + "/plan?plan=" + id;
import { Logo, Theme } from "./Brand";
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
  const [preferred, choose] = useState<Currency>("XLM");
  const live = useMarket();
  const [locked, lock] = useState<typeof live>();
  const editing = panel === "My response" || panel === "Edit plan";
  const quote = editing ? locked : live;
  useEffect(() => {
    if (!editing || !locked) return;
    const timer = setTimeout(
      () => {
        show("");
        err("Rates refreshed. Reopen the form to review your budget.");
      },
      Math.max(0, locked.at + 300000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [editing, locked]);
  const currency = quote ? preferred : "XLM";
  const units = 400 / rate(currency, quote);
  const editable = (n: number) => Number((n / units).toFixed(8));
  const inputAmount = (v: string, original: number) =>
    Number(v) === editable(original) ? original : toUnits(v, currency, quote);
  const [address, setAddress] = useState("");
  const [draft, review] = useState<{
    action: string;
    address: string;
    xdr: string;
    hash: string;
    value: number;
    fee: string;
    merchant: string;
    rev: number;
  }>();
  const money = (n: number) => price(n, currency, quote);
  const short = (a: string) => a.slice(0, 5) + "…" + a.slice(-4);
  const useWallet = p?.state === "open" ? !!address : p?.walletFunded;
  useEffect(() => {
    try {
      const c = localStorage.getItem("owa-currency") as Currency;
      if (codes.includes(c)) choose(c);
      setAddress(sessionStorage.getItem("owa-wallet") || "");
    } catch {}
  }, []);
  function remember(a: string) {
    setAddress(a);
    review(undefined);
    try {
      sessionStorage.setItem("owa-wallet", a);
    } catch {}
  }
  async function walletConnect() {
    wait("connect");
    err("");
    try {
      remember(await connect());
      show("");
    } catch (e) {
      err(e instanceof Error ? e.message : "Could not connect.");
    } finally {
      wait("");
    }
  }
  async function payment(action: string) {
    if (!p) return;
    if (!useWallet) {
      void api(action);
      return;
    }
    if (!address || (p.payer && address !== p.payer)) {
      open("Connect wallet");
      return;
    }
    if (pending.current) return;
    pending.current = true;
    wait("prepare");
    err("");
    review(undefined);
    try {
      const r = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          prepare: true,
          address,
          id: p.id,
          rev: p.rev,
        }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      review({ ...result, action, address, rev: p.rev });
      show("Review transaction");
    } catch (e) {
      err(e instanceof Error ? e.message : "Cannot prepare payment.");
    } finally {
      pending.current = false;
      wait("");
    }
  }
  async function confirm() {
    if (!draft || draft.address !== address || draft.rev !== p?.rev) return;
    wait("sign");
    err("");
    try {
      const signed = await sign(draft.xdr, address);
      await api(draft.action, { signed, address, hash: draft.hash });
    } catch (e) {
      err(e instanceof Error ? e.message : "Signing failed.");
    } finally {
      wait("");
    }
  }
  const picker = (
    <select
      aria-label="Estimate currency"
      className="currency"
      value={currency}
      onChange={(e) => {
        const c = e.target.value as Currency;
        choose(c);
        try {
          localStorage.setItem("owa-currency", c);
        } catch {}
      }}
    >
      {codes.map((c) => (
        <option disabled={!live && c !== "XLM"} key={c}>
          {c}
        </option>
      ))}
    </select>
  );
  const rates = <MarketLine quote={quote} />;
  const walletButton = (
    <button className="outline wallet" onClick={() => open("Connect wallet")}>
      <Wallet size={21} />
      {address ? short(address) : "Connect wallet"}
    </button>
  );

  function navigate(id = "") {
    location.href = id ? urlFor(id) : "/plan";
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
        body: JSON.stringify({ action, id, currency, rev: p?.rev, ...extra }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Please try again.");
      if (action === "create") {
        history.pushState(null, "", urlFor(d.room.id));
        window.scrollTo(0, 0);
      }
      if (action === "logout") {
        remember("");
        history.replaceState(null, "", "/plan");
      }
      set(d);
      if (!silent && action !== "get") show("");
    } catch (e) {
      if (!silent)
        err(e instanceof Error ? e.message : "Please reconnect and try again.");
    } finally {
      pending.current = false;
      wait("");
    }
  }
  useEffect(() => {
    const entry = new URLSearchParams(location.search).get("start");
    const i = [
      "dinner",
      "beach day",
      "birthdays",
      "team lunch",
      "movie night",
      "picnics",
    ].indexOf(entry || "");
    if (i >= 0) write(displayText(samples[i], "XLM"));
    if (entry === "wallet") open("Connect wallet");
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
    lock(live);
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
      {walletButton}
      <button onClick={() => open("Guide")}>How it works</button>
      <button onClick={() => open("Access")}>Pricing</button>
      <button onClick={() => open("My plans")}>
        <Plans size={22} />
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
        <Theme />{" "}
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
              Tell me the occasion, how many people and your budget in{" "}
              {currency}.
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
                placeholder={
                  "Dinner for 5 in Lisbon this Friday, " +
                  money(30000) +
                  " each…"
                }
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
                <div className="compose-tools">
                  {picker}
                  <button
                    type="button"
                    aria-label={listening ? "Stop listening" : "Use voice"}
                    className="voice"
                    onClick={voice}
                  >
                    {listening ? (
                      <>
                        <Stop size={15} />
                        <span>Stop listening</span>
                      </>
                    ) : (
                      <>
                        <Voice size={25} />
                        <span>Use voice</span>
                      </>
                    )}
                  </button>
                </div>
                <button
                  className="primary"
                  disabled={
                    !!busy || !data || listening || text.trim().length < 3
                  }
                >
                  {busy === "create" ? (
                    <>
                      <Orbit className="spin" />
                      Planning…
                    </>
                  ) : (
                    <>
                      Make a plan <Send size={21} />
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
                      write(displayText(samples[i], currency, quote));
                      box.current?.focus();
                    }}
                  >
                    <Icon size={25} />
                    {k}
                  </button>
                );
              })}
              <button
                aria-label={more ? "Fewer examples" : "More examples"}
                onClick={() => expand(!more)}
              >
                <More
                  style={{ transform: more ? "rotate(180deg)" : "" }}
                  size={19}
                />
              </button>
            </div>
            {rates}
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
                <Back size={18} />
                New plan
              </button>
              <div className="row title">
                <div>
                  <h1>
                    {p.activity} in {p.area}
                  </h1>
                  <p>
                    {p.when} · {q.n} {q.n === 1 ? "person" : "people"} ·{" "}
                    {money(p.cap)} max each
                  </p>
                </div>
                <button
                  className="primary"
                  onClick={() => open("Invite friends")}
                >
                  <Invite size={22} /> Invite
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
                            <Edit size={20} /> Edit
                          </button>
                        )}
                    </div>
                    <p>{displayText(p.note, currency, quote)}</p>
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
                            <Outbound size={15} />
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
                        Explore on Maps <Outbound size={16} />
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
                          {money(o.share)}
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
                        {m.demo &&
                        p.host &&
                        ["open", "held"].includes(p.state) ? (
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
                    {["open", "held"].includes(p.state) && (
                      <div className="actions">
                        {p.state === "open" &&
                          p.host &&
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
                    <div className="row">
                      <h2>Group estimate</h2>
                      {picker}
                    </div>
                    {rates}
                    <h3>{money(b.total)}</h3>
                    <p>{b.name}</p>
                    <div className="row">
                      <span>
                        {q.n} × {money(b.unit)}
                      </span>
                      <span>{money(q.n * b.unit)}</span>
                    </div>
                    <div className="row">
                      <span>Shared fee</span>
                      <span>{money(b.fixed)}</span>
                    </div>
                    <div className="row">
                      <span>Group discount</span>
                      <span>−{money(b.discount)}</span>
                    </div>
                    <hr />
                    <div className="row">
                      <b>Up to per guest</b>
                      <b>{money(b.share)}</b>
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
                      Estimate · {price(b.total, "XLM")}. Test funds only. No
                      booking.
                    </p>
                    {p.host && (
                      <>
                        {walletButton}
                        {useWallet ? (
                          <p>
                            {p.payer
                              ? "Deposit wallet " + short(p.payer)
                              : "Sign with Freighter"}{" "}
                            · {xlm(p.held ?? walletAmount(b.total))}
                            {p.state === "held" &&
                            p.held &&
                            p.held > walletAmount(b.total)
                              ? " · " +
                                xlm(p.held - walletAmount(b.total)) +
                                " change on payment"
                              : ""}
                          </p>
                        ) : data?.sponsored ? (
                          <p>
                            Free simulation · the sponsor deposits{" "}
                            {xlm(p.held ?? amount(b.total))} at a reduced demo
                            scale.
                          </p>
                        ) : (
                          <p>
                            Connect a funded Freighter Testnet account to sign.
                          </p>
                        )}
                      </>
                    )}
                    {!data?.contract ? (
                      <small>
                        Testnet contract not configured. Planning stays
                        available.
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
                          Escrow contract <Outbound size={16} />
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
                            Deposit receipt <Outbound size={16} />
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
                            <Outbound size={16} />
                          </a>
                        )}
                        {p.host && (
                          <div className="actions">
                            {p.state === "open" && (
                              <button
                                className="primary"
                                disabled={
                                  !q.ready ||
                                  !!busy ||
                                  (!address && !data.sponsored)
                                }
                                onClick={() => payment("reserve")}
                              >
                                <Wallet size={21} />
                                {useWallet
                                  ? "Review deposit"
                                  : "Reserve test funds"}
                              </button>
                            )}
                            {p.state === "held" && (
                              <>
                                <button
                                  className="primary"
                                  disabled={!!busy || !q.ready}
                                  onClick={() => payment("pay")}
                                >
                                  Pay demo merchant
                                </button>
                                <button
                                  className="outline"
                                  disabled={!!busy}
                                  onClick={() => payment("refund")}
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
                        {displayText(l, currency, quote)}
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
          <Guide size={20} />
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
            <Close />
          </button>
        </div>
        {panel === "Connect wallet" && (
          <>
            <p>Stellar Testnet · Freighter</p>
            <p>
              {address
                ? "Selected wallet"
                : "Connect a Testnet account. You review and sign every transfer in Freighter. Connecting alone does not move funds."}
            </p>
            {address && <p className="key">{address}</p>}
            {p?.payer && p.payer !== address && (
              <p className="key">Use the original deposit account {p.payer}</p>
            )}
            <div className="actions">
              <button
                className="primary"
                disabled={!!busy}
                onClick={walletConnect}
              >
                {busy
                  ? "Connecting…"
                  : address
                    ? "Reconnect"
                    : "Connect Freighter"}
              </button>
              {address ? (
                <button
                  disabled={!!busy}
                  onClick={() => {
                    remember("");
                    open("");
                  }}
                >
                  Disconnect
                </button>
              ) : (
                <a
                  href="https://www.freighter.app/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Get Freighter <Outbound size={16} />
                </a>
              )}
            </div>
          </>
        )}
        {panel === "Review transaction" && draft && (
          <>
            <p>
              Stellar Testnet ·{" "}
              {draft.action === "reserve"
                ? "Escrow deposit"
                : draft.action === "pay"
                  ? "Merchant payment"
                  : "Full refund"}
            </p>
            <h2>
              {xlm(draft.action === "refund" ? p?.held || 0 : draft.value)}
            </h2>
            <p className="key">Wallet · {draft.address}</p>
            <p className="key">Contract · {data?.contract}</p>
            {draft.action !== "refund" && (
              <p className="key">Demo merchant · {draft.merchant}</p>
            )}
            {draft.action === "pay" && (
              <p>Change returned · {xlm((p?.held || 0) - draft.value)}</p>
            )}
            <p>Fee limit · {xlm(Number(draft.fee))}</p>
            <small>
              Review the transaction in Freighter. This quote expires in 85
              seconds.
            </small>
            <div className="actions">
              <button className="primary" disabled={!!busy} onClick={confirm}>
                {busy ? "Waiting…" : "Sign and submit"}
              </button>
              <button disabled={!!busy} onClick={() => open("")}>
                Cancel
              </button>
            </div>
          </>
        )}
        {panel === "Menu" && <div className="stack">{menu}</div>}
        {panel === "Guide" && (
          <>
            <p>
              Describe an outing anywhere by typing or speaking. Browser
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
              transfers use a connected wallet or a demo sponsor. All merchant
              prices are examples. Fiat estimates use market rates for XLM.
              Testnet funds have no cash value.
            </p>
            <a
              href="https://github.com/owamigo/owamigo"
              target="_blank"
              rel="noreferrer"
            >
              Source code <Outbound size={16} />
            </a>
          </>
        )}
        {panel === "Access" && (
          <>
            <p>Guest · Free</p>
            <small>
              Two plans per day and up to 30 seconds of voice input per request.
            </small>
            <p>Free account · 0 XLM</p>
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
              <Leave size={18} /> Sign out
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
                <Outbound />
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
                limit: inputAmount(
                  String(f.limit),
                  p.members.find((m) => m.mine)?.limit || p.cap,
                ),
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
              Your maximum in {currency}
              <input
                name="limit"
                type="number"
                required
                min={1 / units}
                step="any"
                max={10000000 / units}
                defaultValue={editable(
                  p.members.find((m) => m.mine)?.limit || p.cap,
                )}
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
                details: {
                  ...f,
                  count: Number(f.count),
                  cap: inputAmount(String(f.cap), p.cap),
                },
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
              {currency} per guest
              <input
                name="cap"
                type="number"
                required
                min={1 / units}
                step="any"
                max={10000000 / units}
                defaultValue={editable(p.cap)}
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
