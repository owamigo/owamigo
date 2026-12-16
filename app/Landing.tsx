"use client";
import { useState } from "react";
import Image from "next/image";
import { Logo, Theme } from "./Brand";
import {
  Outbound,
  Send,
  Dinner,
  Beach,
  Cinema,
  Voice,
  Invite,
  Wallet,
  Picnic,
  Birthday,
  Lunch,
} from "./Icons";
import { MarketLine, useMarket } from "./Market";
import { quote } from "../lib/plan";
import { price } from "../lib/money";
import "./landing.css";
const activities = [
  ["Dinner", Dinner],
  ["Beach day", Beach],
  ["Birthdays", Birthday],
  ["Team lunch", Lunch],
  ["Movie night", Cinema],
  ["Picnics", Picnic],
] as const;
export default function Landing() {
  const market = useMarket();
  const [count, change] = useState(5);
  const plan = quote({
    activity: "Dinner",
    cap: 28000,
    members: Array.from({ length: count }, (_, i) => ({
      name: "Guest",
      id: String(i),
      status: "in",
      limit: 28000,
      demo: true,
    })),
  }).best;
  return (
    <div className="landing">
      <header>
        <a href="/" className="brand">
          <Logo />
          owamigo
        </a>
        <nav>
          <a href="#split">Try a split</a>
          <a href="#how">How it works</a>
          <a href="/plan?start=wallet">Connect wallet</a>
        </nav>
        <Theme />
        <a className="go" href="/plan">
          Open app <Outbound size={18} />
        </a>
      </header>
      <main>
        <section className="intro">
          <div className="lead">
            <h1>
              Get it out of
              <br />
              the group
              <br />
              <em>
                chat.
                <svg viewBox="0 0 240 27" aria-hidden="true">
                  <path
                    d="M4 20 Q85 -2 234 8 Q119 8 71 23"
                    stroke="var(--citrus)"
                    fill="none"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </svg>
              </em>
            </h1>
            <p>
              Tell Owamigo what you have in mind. Your AI planner finds a split
              everyone can afford, even when the guest list changes.
            </p>
            <div className="start">
              <a className="go" href="/plan">
                Plan something <Send size={21} />
              </a>
              <a href="#split">
                Try a split <span>↓</span>
              </a>
            </div>
            <small>Free to plan. No wallet required.</small>
          </div>
          <div className="scene">
            <Image
              src="/dinner.png"
              alt="Four friends sharing pizza around a cobalt blue table"
              width={1254}
              height={1254}
              sizes="(max-width:760px) 94vw, 49vw"
              priority
            />
            <div className="say">
              <Dinner size={25} /> Pizza tonight?
            </div>
            <div className="reply">
              I’m in!
              <svg aria-hidden="true" viewBox="0 0 28 18" width="24">
                <path
                  stroke="currentColor"
                  strokeWidth="2.6"
                  fill="none"
                  d="m1 8 6 6L19 2 M11 11l4 4L27 3"
                />
              </svg>
            </div>
          </div>
        </section>
        <div className="strip">
          {activities.map(([name, Icon]) => (
            <a
              key={name}
              href={"/plan?start=" + encodeURIComponent(name.toLowerCase())}
            >
              <Icon size={34} />
              {name}
            </a>
          ))}
        </div>
        <section className="try" id="split">
          <div>
            <h2>
              One friend
              <br />
              can’t make it?
            </h2>
            <p>
              Take five diners down to four. The group loses its discount, so
              Owamigo finds a cheaper table that still fits a 70 XLM limit per
              person.
            </p>
            <a href="/plan?start=dinner">
              Open this dinner <Outbound size={20} />
            </a>
          </div>
          <div className="bill">
            <div className="row">
              <strong>
                <Dinner size={29} /> Dinner
              </strong>
              <div className="stepper">
                <button
                  disabled={count <= 2}
                  aria-label="Remove guest"
                  onClick={() => change(count - 1)}
                >
                  −
                </button>
                {count} guests
                <button
                  disabled={count >= 10}
                  aria-label="Add guest"
                  onClick={() => change(count + 1)}
                >
                  +
                </button>
              </div>
            </div>
            <div className="tickets" aria-hidden="true">
              {Array.from({ length: count }, (_, i) => (
                <span
                  key={i}
                  style={{ transform: "rotate(" + ((i % 3) - 1) * 10 + "deg)" }}
                >
                  <i />
                </span>
              ))}
            </div>
            <div aria-live="polite">
              <strong className="sum" key={count}>
                {price(plan.share, "XLM")}
              </strong>{" "}
              per person
              <div>
                {plan.name} · {price(plan.total, "XLM")} total
              </div>
            </div>
            {market && (
              <p>
                {price(plan.total, "USD", market)} /{" "}
                {price(plan.total, "NGN", market)}
              </p>
            )}
            <MarketLine quote={market} />
            <small>Sample offers · Testnet XLM has no cash value.</small>
          </div>
        </section>
        <section className="steps" id="how">
          <h2>From “maybe” to “see you there.”</h2>
          <div>
            <Voice size={48} />
            <h3>Say the plan</h3>
            <p>
              Type or speak your date, place and budget. Check the itinerary and
              adjust the details.
            </p>
          </div>
          <div>
            <Invite size={48} />
            <h3>Share one link</h3>
            <p>
              Friends set their own limits. See the split update when someone
              joins or drops out.
            </p>
          </div>
          <div>
            <Wallet size={48} />
            <h3>Try a deposit</h3>
            <p>
              Sign with Freighter on Stellar Testnet or try the sponsored demo.
              No real money or bookings.
            </p>
          </div>
        </section>
        <section className="endcap">
          <Image
            src="/beach.png"
            alt="Friends running through the surf at sunset"
            width={2172}
            height={724}
            sizes="100vw"
          />
          <a className="go" href="/plan">
            Start a plan <Send size={21} />
          </a>
        </section>
      </main>
      <footer>
        <a href="/" className="brand">
          <Logo />
          owamigo
        </a>
        <a href="https://github.com/owamigo/owamigo">
          GitHub <Outbound size={19} />
        </a>
      </footer>
    </div>
  );
}
