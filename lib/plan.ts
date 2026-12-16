import { z } from "zod";
export const kinds = [
  "Dinner",
  "Beach day",
  "Birthday",
  "Lunch",
  "Movie night",
  "Picnic",
] as const;
export const spec = z.object({
  activity: z.enum(kinds),
  area: z.string().trim().min(1).max(64),
  when: z.string().max(60),
  count: z.number().int().min(1).max(20),
  cap: z.number().int().min(1).max(10000000),
  note: z.string().max(350),
});
export type Spec = z.infer<typeof spec>;
export const samples = [
  "Dinner for 5 in Victoria Island this Friday, ₦28,000 each. Somewhere quiet.",
  "A beach day for 6 in Lekki on Saturday with a ₦210,000 total budget.",
  "A birthday for 8 in Ikoyi next Sunday. Budget ₦40,000 per person.",
  "Team lunch for 10 in Yaba tomorrow. Keep it below ₦15,000 each.",
  "Movie night for 4 in Ikeja on Friday. ₦12,000 each.",
  "A picnic for 3 in Lagos on Sunday, ₦24,000 total.",
];
export function parseLocal(text: string): Spec {
  const t = text
    .toLowerCase()
    .replaceAll(",", "")
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (v) =>
      String(
        "zero one two three four five six seven eight nine ten"
          .split(" ")
          .indexOf(v),
      ),
    );
  const count = Number(
    t.match(/(?:for|of|we are)\s+(\d{1,2})\b/)?.[1] ??
      t.match(/(\d+)\s+(people|friends|guests|of us)/)?.[1] ??
      4,
  );
  const money =
    t.match(/(?:₦|ngn\s*|budget of |below |under )(\d+(?:\.\d+)?)\s*(k)?/) ??
    t.match(/\b(\d+)(k)\b/);
  const budget = money ? Number(money[1]) * (money[2] ? 1000 : 1) : 0;
  const area =
    text.match(
      /\bin ([a-z ]+?)(?= (?:this|on|next|tomorrow|today|for|with|at|under|tonight|by)\b|[.,]|$)/i,
    )?.[1] || "Lagos";
  const when =
    t.match(
      /(?:(?:this|next) )?(?:tomorrow|today|tonight|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day)/,
    )?.[0] || "Flexible";
  const activity =
    kinds.find((k) => t.includes(k.toLowerCase().split(" ")[0])) || "Dinner";
  return spec.parse({
    activity,
    area,
    when,
    count,
    cap: budget
      ? Math.floor(
          budget /
            (/\b(?:each|per person|per head|apiece)\b/.test(t) ? 1 : count),
        )
      : 25000,
    note: "Check these details before inviting anyone. Missing details use editable defaults.",
  });
}
export type Member = {
  id: string;
  name: string;
  limit: number;
  status: "in" | "out" | "waiting";
  demo: boolean;
};
export type Plan = Spec & {
  id: string;
  owner: string;
  source: string;
  members: Member[];
  log: string[];
  rev: number;
  state: "open" | "holding" | "held" | "closing" | "paid" | "refunded";
  reserve?: string;
  close?: string;
  held?: number;
  payer?: string;
  selected?: number;
  places?: { name: string; url: string }[];
};
const prices = {
  Dinner: [
    ["Courtyard table", 22000, 30000],
    ["Garden kitchen", 17500, 12000],
    ["Supper club", 27000, 38000],
  ],
  "Beach day": [
    ["Private cabana", 24000, 75000],
    ["Beach picnic", 16000, 25000],
    ["Sunset terrace", 30000, 85000],
  ],
  Birthday: [
    ["Party room", 30000, 65000],
    ["Cake and dinner", 19500, 35000],
    ["Rooftop party", 36000, 90000],
  ],
  Lunch: [
    ["Shared platters", 12000, 28000],
    ["Lunch boxes", 8500, 6000],
    ["Private dining", 19000, 32000],
  ],
  "Movie night": [
    ["Cinema and snacks", 9500, 10000],
    ["Matinee", 6000, 4000],
    ["Screen rental", 14000, 40000],
  ],
  Picnic: [
    ["Picnic baskets", 5500, 6500],
    ["Bring a blanket", 3500, 3500],
    ["Styled picnic", 8700, 12000],
  ],
} as const;
export function quote(
  p: Pick<Plan, "members" | "activity" | "cap" | "selected">,
) {
  const active = p.members.filter((x) => x.status !== "out"),
    n = active.length;
  const cap = Math.min(p.cap, ...active.map((x) => x.limit));
  const offers = prices[p.activity].map(([name, unit, fixed], index) => {
    const gross = unit * n + fixed;
    const discount = n >= 5 ? Math.floor(gross * 0.1) : 0;
    const total = gross - discount;
    const share = Math.ceil(total / Math.max(n, 1));
    return {
      name,
      unit,
      fixed,
      index,
      gross,
      discount,
      total,
      share,
      fits: n > 0 && share <= cap,
    };
  });
  const best =
    offers.find((o) => o.index === p.selected && o.fits) ??
    offers.find((o) => o.fits) ??
    offers[1];
  return {
    n,
    offers,
    best,
    ready: best.fits && active.every((x) => x.status === "in"),
  };
}
export function amount(total: number) {
  return Math.ceil(total / 100);
} // stroops, demo scale
export const naira = (v: number) => "₦" + v.toLocaleString("en-US");
export const xlm = (v: number) => (v / 1e7).toFixed(7) + " test XLM";
export type PublicPlan = Omit<Plan, "owner" | "members"> & {
  host: boolean;
  walletFunded: boolean;
  members: (Omit<Member, "id" | "limit"> & { mine: boolean; limit?: number })[];
  q: ReturnType<typeof quote>;
};
