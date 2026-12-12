import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Boxes, Globe, Wallet, FileText, Users, BarChart3, CalendarCheck, Bell, ShoppingCart, MapPin, Menu as MenuIcon, X, Check, Search } from "lucide-react";
import { getCurrentUser } from "@/services/api";
import { Button } from "@/components/ui/button";
import { home } from "./login";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Thousnd Business: stock, sales and a website for your shop" },
      { name: "description", content: "Keep track of your stock, sell online with your own website, and see your money clearly. Made in Nigeria by Thousnd Technologies." },
      { property: "og:title", content: "Thousnd Business" },
      { property: "og:description", content: "Stock, sales and a website for your shop. Try it free for 14 days." },
    ],
  }),
});

const LOOKS = [
  { id: "MARKET", name: "Market", accent: "#146c43", note: "Provisions, wholesale, general goods" },
  { id: "FASHION", name: "Fashion", accent: "#3b3556", note: "Clothing, shoes, bags" },
  { id: "COUNTER", name: "Counter", accent: "#a8380f", note: "Food and small sellers" },
  { id: "GADGETS", name: "Phones and gadgets", accent: "#1d4ed8", note: "New, UK used, refurbished" },
  { id: "BEAUTY", name: "Beauty", accent: "#8f2d4e", note: "Skin care, hair, makeup" },
  { id: "HOME", name: "Home and furniture", accent: "#4a5d3a", note: "Furniture, decor, appliances" },
];

const STEPS = [
  ["Add what you stock", "Type in your items or import a list. Each item can have sizes, colours and prices, and you can keep stock in more than one place."],
  ["Pick a look and publish", "Choose one of six store designs, add your logo and banner, and your website is live. No designer, no hosting to buy."],
  ["Customers order and pay", "They choose what they want, pay with their card or transfer, or pay on delivery. Your stock goes down by itself."],
];

const MONEY = [
  ["Restock advice", "What to buy, when, and how much. Shows what is selling fast, what is stuck, and how much money is sitting on your shelf."],
  ["Invoices", "Counter sales and invoices for other businesses, with a payment link. Stock comes out when you send it."],
  ["Expenses and bills", "Write down what you spend and what you owe, and see profit for the month."],
  ["Visitor map", "See how many people looked at your website this week, and roughly where they are."],
  ["Team and roles", "Give staff their own sign-in for their own location. Managers and owners see more."],
  ["Business types", "Pick what you sell and the app suggests categories, sizes and units to start with."],
];

const PLANS = [
  { id: "STARTER", name: "Starter", monthly: 4500, yearly: 45000, line: "For a shop that is growing", items: ["300 items", "2 locations, 3 users", "All six store looks, no badge", "Invoices, expenses and bills", "Monthly report and accountant link", "Tax checklist and restock advice", "Visitor map"] },
  { id: "BUSINESS", name: "Business", monthly: 12000, yearly: 120000, line: "For several locations and a team", featured: true, items: ["Unlimited items", "5 locations, 10 users", "Everything in Starter", "Cash forecast", "Owner alerts and daily summary"] },
];

const FAQ = [
  ["Do I need a website already?", "No. That is the point. Add your items, pick a look, and your shop has a website customers can open on their phones."],
  ["Do my customers need an account?", "No. They open your link, add items to a bag and check out. Nothing to sign up for."],
  ["Where does the money go?", "Online payments go through Paystack straight into your own bank account. Thousnd Business takes no cut of your sales. Paystack charges its own fee, and you can see it in the app."],
  ["Can customers pay when the order arrives?", "Yes. You can switch on pay on delivery, and offer free pick-up. You set your own delivery areas and prices."],
  ["What happens after the 14 days?", "Every new business gets the Business plan free for 14 days. After that you choose Starter or Business. Nothing you added is deleted."],
  ["Can I use my own domain, like mybrand.com.ng?", "Not yet. Your shop gets its own address on Thousnd Business now. Buying or connecting your own domain inside the app is next."],
  ["Is there a phone app?", "The website works on any phone today. A full app for Android and iPhone, with sales that work without network, is being planned."],
];


function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-[260px] rounded-[34px] border-[6px] border-foreground bg-background shadow-xl" aria-hidden>
      <div className="mx-auto mt-1.5 h-1.5 w-16 rounded-full bg-foreground/80" />
      <div className="h-[470px] overflow-hidden rounded-b-[26px]">{children}</div>
    </div>
  );
}

function StorePhone() {
  const items = [["Two-tone tracksuit", "₦45,000", "#3b3556"], ["Ankara co-ord set", "₦32,500", "#a8380f"], ["Canvas sneakers", "₦28,000", "#4a5d3a"], ["Leather slides", "₦18,000", "#1d4ed8"]];
  return (
    <Phone>
      <div className="flex items-center justify-between px-3 py-2.5"><span className="text-[13px] font-bold">Ada Style</span><span className="rounded-full bg-[#3b3556] px-2.5 py-1 text-[10px] font-semibold text-white">Bag (2)</span></div>
      <div className="mx-3 flex h-24 overflow-hidden rounded-2xl bg-[#3b3556]">
        <div className="flex-1 p-3 text-white"><div className="text-[13px] font-semibold leading-tight">New arrivals this week</div><div className="mt-1.5 inline-block rounded-full bg-white px-2 py-0.5 text-[9px] font-semibold text-[#3b3556]">Shop now</div></div>
        <div className="w-24 bg-[#e8e3f0]" />
      </div>
      <div className="flex gap-1.5 px-3 pt-3 text-[10px]">{["All", "Dresses", "Shoes", "Bags"].map((c, i) => <span key={c} className={`rounded-full border px-2.5 py-1 ${i === 0 ? "border-foreground" : "border-border text-muted-foreground"}`}>{c}</span>)}</div>
      <div className="grid grid-cols-2 gap-2 p-3">
        {items.map(([n, pr, c]) => (
          <div key={n}>
            <div className="aspect-[4/5] rounded-xl" style={{ background: c + "22" }} />
            <div className="mt-1 text-[10px] leading-tight">{n}</div>
            <div className="text-[11px] font-bold">{pr}</div>
            <div className="mt-0.5 text-[9px] font-semibold text-[#3b3556]">In stock</div>
          </div>
        ))}
      </div>
    </Phone>
  );
}

function Shot({ src, alt }: { src: string; alt: string }) {
  return <img src={src} alt={alt} loading="lazy" width={1760} className="h-auto w-full rounded-xl border bg-card shadow-lg" />;
}

function StockMock() {
  const rows = [["Peak milk 400g", "148", ""], ["Indomie carton", "12", "Low"], ["Golden Penny 2kg", "64", ""], ["Dano milk 900g", "0", "Out"]];
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm" aria-hidden>
      <div className="mb-3 flex items-center justify-between text-sm"><strong>Stock items</strong><span className="text-xs text-muted-foreground">Main shop</span></div>
      {rows.map(([n, q, f]) => (
        <div key={n} className="flex items-center justify-between border-t py-2.5 text-sm">
          <span>{n}</span>
          <span className="flex items-center gap-2">{f && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${f === "Out" ? "bg-destructive/10 text-destructive" : "bg-warn/20 text-warn-foreground"}`}>{f === "Out" ? "Out of stock" : "Running low"}</span>}<strong>{q}</strong></span>
        </div>
      ))}
    </div>
  );
}

function AlertMock() {
  const rows = [["Sale voided", "Chika voided invoice INV-0042 (₦86,000)", "Flagged"], ["Stock taken out at 10:42 pm", "20 cartons of Indomie, by Emeka", "Flagged"], ["Today's summary", "Sales ₦412,000 · Spending ₦96,000", ""]];
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm" aria-hidden>
      {rows.map(([t, d, f], i) => (
        <div key={t} className={`py-2.5 text-sm ${i ? "border-t" : ""}`}><div className="flex items-center justify-between gap-2"><strong>{t}</strong>{f && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">{f}</span>}</div><div className="text-xs text-muted-foreground">{d}</div></div>
      ))}
    </div>
  );
}

function Story({ id, title, text, points, visual, flip }: { id?: string; title: string; text: string; points: string[]; visual: React.ReactNode; flip?: boolean }) {
  return (
    <div id={id} className="scroll-mt-24 grid items-center gap-10 py-10 md:grid-cols-2 md:gap-16">
      <div className={flip ? "md:order-2" : ""}>
        <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h3>
        <p className="mt-3 text-muted-foreground">{text}</p>
        <ul className="mt-5 space-y-2 text-sm">{points.map(x => <li key={x} className="flex gap-2"><span aria-hidden className="font-bold">+</span><span>{x}</span></li>)}</ul>
      </div>
      <div className={flip ? "md:order-1" : ""}>{visual}</div>
    </div>
  );
}

const KINDS = ["Provisions and supermarkets", "Wholesalers", "Fashion and shoes", "Phones and gadgets", "Beauty and skin care", "Food sellers", "Furniture and home", "Warehouses"];

const FEATURE_MENU: [string, string, string][] = [
  ["Stock and locations", "Count what you have, in every place", "#stock"],
  ["Your website", "Six looks, with a live preview", "#looks"],
  ["Cash forecast", "Know before cash runs short", "#cash"],
  ["Tax and your accountant", "Dates, reminders and a read-only link", "#tax"],
  ["Owner alerts", "Watch the shop from anywhere", "#watch"],
  ["Payments and delivery", "Paid into your own account", "#payments"],
];
const TYPE_MENU: [string, string, string][] = [
  ["Provisions and supermarkets", "Packed goods, cartons, fast sellers", "#kinds"],
  ["Fashion and beauty", "Sizes, colours and shades", "#kinds"],
  ["Phones and gadgets", "New, UK used and refurbished", "#kinds"],
  ["Food sellers", "A menu people can order from", "#kinds"],
  ["Wholesalers and warehouses", "Many locations, one stock count", "#kinds"],
];

function NavMenu({ label, items }: { label: string; items: [string, string, string][] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(o => !o)} className="inline-flex items-center gap-1 hover:underline">
        {label}<span aria-hidden className={`text-xs transition ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-3 w-80 rounded-2xl border bg-card p-2 shadow-xl">
          {items.map(([t, d, h]) => (
            <a key={t} href={h} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 hover:bg-surface-container">
              <span className="block font-semibold">{t}</span><span className="block text-sm text-muted-foreground">{d}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Announcement() {
  const [gone, setGone] = useState(false);
  useEffect(() => { try { if (localStorage.getItem("tb_announce") === "off") setGone(true); } catch { /* ignore */ } }, []);
  if (gone) return null;
  return (
    <div className="bg-foreground text-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 text-sm">
        <p className="min-w-0 flex-1 text-center">New businesses get 14 days of everything, free. <Link to="/register" className="font-bold underline">Start now</Link></p>
        <button type="button" aria-label="Close" onClick={() => { setGone(true); try { localStorage.setItem("tb_announce", "off"); } catch { /* ignore */ } }} className="shrink-0 rounded p-1 hover:bg-background/10"><X className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

const CLUSTER = [
  { icon: Boxes, label: "Stock", pos: "left-[6%] top-[8%]" },
  { icon: Globe, label: "Website", pos: "left-[26%] top-[0%]" },
  { icon: Wallet, label: "Cash forecast", pos: "left-[54%] top-[4%]" },
  { icon: Users, label: "Team", pos: "left-[80%] top-[10%]" },
  { icon: FileText, label: "Invoices", pos: "left-[89%] top-[46%]" },
  { icon: BarChart3, label: "Monthly report", pos: "left-[78%] top-[78%]" },
  { icon: CalendarCheck, label: "Tax dates", pos: "left-[50%] top-[86%]" },
  { icon: Bell, label: "Owner alerts", pos: "left-[22%] top-[82%]" },
  { icon: ShoppingCart, label: "Restock advice", pos: "left-[9%] top-[60%]" },
  { icon: MapPin, label: "Visitor map", pos: "left-[14%] top-[33%]" },
];

function Cluster() {
  return (
    <section id="everything" className="mx-auto max-w-6xl px-4 py-6">
      <div className="rounded-[2rem] bg-gradient-to-br from-accent/20 via-surface-container-lowest to-surface-container px-4 py-14 md:py-0">
        <div className="relative mx-auto hidden h-[440px] md:block">
          <h2 className="absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-1/2 text-center text-4xl font-extrabold leading-tight tracking-tight">One app with everything a shop needs to grow</h2>
          {CLUSTER.map(({ icon: Icon, label, pos }) => (
            <div key={label} className={`absolute flex w-28 -translate-x-1/2 flex-col items-center gap-2 text-center text-sm font-semibold ${pos}`}>
              <span className="grid h-14 w-14 place-items-center rounded-full bg-card shadow-md"><Icon className="h-6 w-6" /></span>{label}
            </div>
          ))}
        </div>
        <div className="md:hidden">
          <h2 className="text-center text-3xl font-extrabold tracking-tight">One app with everything a shop needs to grow</h2>
          <div className="mt-8 grid grid-cols-3 gap-4">
            {CLUSTER.map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-2 text-center text-xs font-semibold"><span className="grid h-12 w-12 place-items-center rounded-full bg-card shadow"><Icon className="h-5 w-5" /></span>{label}</div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PayCard() {
  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl border bg-card p-5 shadow-xl" aria-hidden>
      <div className="flex items-center justify-between text-sm"><strong>Ada Style</strong><span className="text-xs text-muted-foreground">Invoice INV-0042</span></div>
      <div className="mt-5 text-xs text-muted-foreground">Amount to pay</div>
      <div className="mt-1 text-4xl font-extrabold leading-snug">₦86,000</div>
      <div className="mt-5 space-y-2 text-sm">
        {[["Pay with card", true], ["Pay with bank transfer", false], ["Pay with USSD", false]].map(([t, on]) => (
          <div key={String(t)} className={`flex items-center justify-between rounded-lg border px-3 py-2.5 ${on ? "border-foreground" : ""}`}><span>{t as string}</span><span className={`h-4 w-4 rounded-full border ${on ? "border-4 border-foreground" : ""}`} /></div>
        ))}
      </div>
      <div className="mt-5 grid h-11 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-foreground">Pay ₦86,000</div>
      <p className="mt-3 text-center text-[11px] text-muted-foreground">Secured by Paystack. Money goes to the seller's account.</p>
    </div>
  );
}

type Cell = boolean | string;
const COMPARE: { group: string; rows: [string, Cell, Cell, Cell][] }[] = [
  { group: "Store and website", rows: [
    ["Your own website with all six looks", true, true, true],
    ["No “Made with Thousnd Business” badge", true, true, true],
    ["Online payments with Paystack", true, true, true],
    ["Pay on delivery and free pick-up", true, true, true],
    ["Visitor map", false, true, true],
  ] },
  { group: "Stock and team", rows: [
    ["Items", "30", "300", "Unlimited"],
    ["Locations", "1", "2", "5"],
    ["Team members", "1", "3", "10"],
    ["Stock requests between locations", false, true, true],
    ["Alerts for unusual stock withdrawals", false, false, true],
  ] },
  { group: "Sales and money", rows: [
    ["Invoices with a payment link", false, true, true],
    ["Expenses and bills", false, true, true],
    ["Restock advice", false, true, true],
    ["Cash forecast", false, false, true],
  ] },
  { group: "Reports and tax", rows: [
    ["Monthly report and accountant link", false, true, true],
    ["Tax checklist and reminders", false, true, true],
  ] },
  { group: "Watching the business", rows: [
    ["Staff activity and daily summary", false, true, true],
    ["Owner alerts for discounts, voids and odd hours", false, false, true],
  ] },
];

function CompareTable() {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const groups = COMPARE.map(g => ({ ...g, rows: g.rows.filter(r => !term || r[0].toLowerCase().includes(term) || g.group.toLowerCase().includes(term)) })).filter(g => g.rows.length);
  const show = (c: Cell) => c === true ? <Check className="mx-auto h-5 w-5 text-green-700" aria-label="Included" /> : c === false ? <span className="block text-center text-muted-foreground" aria-label="Not included">–</span> : <span className="block text-center">{c}</span>;
  return (
    <div className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h3 className="text-2xl font-extrabold tracking-tight">Compare the plans</h3>
        <label className="relative block w-full sm:w-72"><span className="sr-only">Search the comparison</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search, for example invoices" className="h-11 w-full rounded-full border bg-background pl-9 pr-4 text-sm" /></label>
      </div>
      <div className="mt-5 overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[420px] text-sm">
          <thead><tr className="border-b bg-surface-container-low text-left"><th className="p-3 font-semibold">What you get</th><th className="w-28 p-3 text-center font-semibold">Starter</th><th className="w-28 p-3 text-center font-semibold">Business</th></tr></thead>
          {groups.map(g => (
            <tbody key={g.group}>
              <tr><th colSpan={3} className="bg-surface-container px-3 py-2 text-left text-xs font-bold">{g.group}</th></tr>
              {g.rows.map(r => <tr key={r[0]} className="border-t"><td className="p-3">{r[0]}</td><td className="p-3">{show(r[2])}</td><td className="p-3">{show(r[3])}</td></tr>)}
            </tbody>
          ))}
          {groups.length === 0 && <tbody><tr><td colSpan={3} className="p-6 text-center text-muted-foreground">Nothing matches “{q}”. Try another word.</td></tr></tbody>}
        </table>
      </div>
    </div>
  );
}

function FootCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="text-sm font-bold">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm text-background/65">{links.map(([t, h]) => <li key={t}><a href={h} className="hover:text-background hover:underline">{t}</a></li>)}</ul>
    </div>
  );
}

function Landing() {
  const navigate = useNavigate();
  const [yearly, setYearly] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => { const u = getCurrentUser(); if (u) navigate({ to: home(u) }); }, [navigate]);
  const naira = (n: number) => (n === 0 ? "₦0" : "₦" + n.toLocaleString("en-NG"));

  return (
    <div className="bg-background text-foreground">
      <Announcement />
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <a href="#top" className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight">Thousnd Business</span>
            <span className="hidden text-[11px] text-muted-foreground sm:block">by Thousnd Technologies</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm md:flex" aria-label="Main">
            <a href="#how" className="hover:underline">How it works</a>
            <NavMenu label="Features" items={FEATURE_MENU} />
            <NavMenu label="Business types" items={TYPE_MENU} />
            <a href="#pricing" className="hover:underline">Pricing</a>
            <a href="#faq" className="hover:underline">Questions</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="hidden h-10 sm:inline-flex"><Link to="/login">Sign in</Link></Button>
            <Button asChild className="h-10 bg-accent px-4 text-accent-foreground"><Link to="/register">Start free trial</Link></Button>
            <button type="button" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(m => !m)} className="grid h-10 w-10 place-items-center rounded-lg border md:hidden"><MenuIcon className="h-5 w-5" /></button>
          </div>
        </div>
        {menu && (
          <nav className="border-t bg-background px-4 py-3 text-sm md:hidden" aria-label="Menu">
            {[["How it works", "#how"], ["Features", "#everything"], ["Store looks", "#looks"], ["Pricing", "#pricing"], ["Questions", "#faq"]].map(([t, h]) => <a key={h} href={h} onClick={() => setMenu(false)} className="block py-2.5 font-semibold">{t}</a>)}
            <Link to="/login" className="block py-2.5 font-semibold">Sign in</Link>
          </nav>
        )}
      </header>

      <main id="top">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:pt-20 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Know your stock. Sell online. See your money.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              One app for shops, wholesalers and warehouses. Count what you have, put it on your own website, and know how the month is going before it ends.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="h-12 bg-accent px-7 text-base text-accent-foreground"><Link to="/register">Start your 14-day trial</Link></Button>
              <Button asChild variant="outline" className="h-12 px-7 text-base"><a href="#looks">See the store looks</a></Button>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Try it free for 14 days. Plans start at ₦4,500 a month.</p>
          </div>
          <div className="relative pb-10 sm:px-6">
            <img src="/looks/ada-style.webp" alt="An online shop called Ada Style, with a banner and a grid of fashion items priced in naira" width={1152} height={864} className="h-auto w-full rounded-2xl border bg-card shadow-2xl" fetchPriority="high" />
            <div className="absolute -left-2 bottom-16 hidden max-w-[210px] rounded-xl border bg-card px-3 py-2.5 text-xs shadow-lg sm:block" aria-hidden>
              <strong>New order · ₦45,000</strong><br /><span className="text-muted-foreground">Two-tone tracksuit, M. Paid. Stock is now 19.</span>
            </div>
            <div className="absolute -right-2 top-16 hidden max-w-[190px] rounded-xl border bg-card px-3 py-2.5 text-xs shadow-lg sm:block" aria-hidden>
              <strong>Cash gets tight in week 7</strong><br /><span className="text-muted-foreground">You have time to collect what you are owed.</span>
            </div>
          </div>
        </section>

        <section id="kinds" className="scroll-mt-24 border-y bg-surface-container-lowest" aria-label="Kinds of business">
          <div className="mx-auto flex max-w-6xl flex-wrap gap-x-8 gap-y-2 px-4 py-4 text-sm font-semibold text-muted-foreground">
            {KINDS.map(k => <span key={k}>{k}</span>)}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-2xl font-extrabold leading-snug tracking-tight sm:text-4xl">Stock in a notebook, orders in WhatsApp and money in your head is a lot to carry.</p>
            <div className="mt-8 grid gap-6 text-muted-foreground sm:grid-cols-3">
              <p><strong className="text-foreground">You don't know what is left.</strong> You find out it's gone when a customer asks for it.</p>
              <p><strong className="text-foreground">Customers can't find you.</strong> Without a website, you depend on people scrolling past your status.</p>
              <p><strong className="text-foreground">The month surprises you.</strong> The rent is due, and you can't tell if there will be enough.</p>
            </div>
          </div>
          <img src="/photos/shopkeeper.webp" alt="A shop owner in her provisions shop holding up a phone" width={512} height={288} className="h-auto w-full rounded-2xl object-cover shadow-lg" />
        </section>

        <section id="how" className="border-y bg-surface-container-lowest">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className="max-w-xl text-3xl font-extrabold tracking-tight">From a shelf of goods to a shop people can order from</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-foreground font-bold text-background">{i + 1}</span>
                  <div><h3 className="text-lg font-bold">{t}</h3><p className="mt-1 text-muted-foreground">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Cluster />

        <section className="mx-auto max-w-6xl px-4 pb-6">
          <Story id="stock" title="Always know what is on the shelf" text="Record stock coming in and going out, in more than one place if you have to. See what is running low before it runs out." points={["Items with sizes, colours and prices", "Low stock and out of stock warnings", "Count the shelf and fix the difference, with a record of who changed what"]} visual={<StockMock />} />
          <Story id="cash" flip title="Know if there will be enough money" text="Write down your spending and your bills. The cash forecast looks ahead and warns you in time, not after the rent is due." points={["Repeating bills come back on their own", "Customers who pay late are counted in", "A weekly warning when cash will run short"]} visual={<Shot src="/shots/forecast.webp" alt="The cash forecast screen: a line of expected cash over eight weeks, a dashed line for slower sales, and a warning that cash gets tight around 20 January" />} />
          <Story id="tax" title="Be ready when tax and your accountant come" text="Answer a few questions and see which dates apply to you. Send your accountant a read-only link to the monthly report." points={["VAT, PAYE and yearly return dates, with reminders", "Monthly report as a spreadsheet or to print", "Links expire, and you can cancel them any time"]} visual={<Shot src="/shots/tax.webp" alt="The tax screen: sales so far against the small business limit, and the dates to keep with days left" />} />
          <Story id="watch" flip title="Watch the shop when you are away" text="See each day's sales and spending, and get told when something looks wrong." points={["Big discounts, voided sales and removed payments are flagged", "Work outside opening hours is flagged for your team, not for you", "A daily summary after closing"]} visual={<AlertMock />} />
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="max-w-xl text-3xl font-extrabold tracking-tight">For the shop you already run</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">Provisions, fashion, phones, food, furniture or a warehouse full of cartons. Set it up around what you sell.</p>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
            {[["provisions", "Provisions and supermarkets", "A provisions shop with shelves of packed goods"], ["fashion", "Fashion and shoes", "A boutique with racks of colourful clothes"], ["phones", "Phones and gadgets", "Shelves of phones in a phone shop"], ["food", "Food sellers", "A plate of jollof rice with chicken and plantain"], ["home", "Furniture and home", "A furnished living room"], ["warehouse", "Wholesalers and warehouses", "Tall racks of boxes in a warehouse"]].map(([f, t, alt]) => (
              <figure key={f} className="relative overflow-hidden rounded-xl bg-muted">
                <img src={`/photos/${f}.webp`} alt={alt} loading="lazy" className="aspect-[4/5] w-full object-cover md:aspect-[4/3]" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10 text-sm font-semibold text-white">{t}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="looks" className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="max-w-xl text-3xl font-extrabold tracking-tight">A website that fits what you sell</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">Six designs, each laid out for a different kind of shop. Change the main colour to match your brand, and add your logo and banner. See it on a phone and on a computer before you publish.</p>
          <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3">
            {LOOKS.map(l => (
              <div key={l.id} className="rounded-xl border bg-card p-3">
                <img src={`/looks/${l.id}.webp`} alt={`The ${l.name} store look, with a banner and product photos`} loading="lazy" width={1152} height={864} className="aspect-[4/3] w-full rounded-lg object-cover object-top" />
                <div className="mt-3 px-1 pb-1"><div className="font-bold">{l.name}</div><div className="text-sm text-muted-foreground">{l.note}</div></div>
              </div>
            ))}
          </div>
        </section>

        <section id="money" className="bg-foreground text-background">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight">And the rest of the shop</h2>
            <p className="mt-3 max-w-xl text-background/70">Everything is in the same place, so your stock, sales and money always agree.</p>
            <dl className="mt-10 grid gap-x-12 gap-y-7 md:grid-cols-2">
              {MONEY.map(([t, d]) => (
                <div key={t} className="border-t border-background/20 pt-4">
                  <dt className="text-lg font-bold">{t}</dt>
                  <dd className="mt-1 text-background/70">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="payments" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-10">
          <div className="grid items-center gap-10 rounded-[2rem] bg-accent/15 px-6 py-12 md:grid-cols-2 md:px-12">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Get paid into your own account</h2>
              <p className="mt-3 max-w-md text-muted-foreground">Customers pay by card, bank transfer or USSD through Paystack, and the money goes straight to your bank account.</p>
              <ul className="mt-5 space-y-2 text-sm"><li>+ A payment link on every invoice</li><li>+ Online checkout on your website</li><li>+ Pay on delivery and free pick-up, if you want them</li></ul>
            </div>
            <PayCard />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Delivery on your terms</h2>
              <ul className="mt-6 space-y-4">
                
                <li><strong>Your delivery areas and prices.</strong> <span className="text-muted-foreground">Set a price for each area, offer free pick-up, and switch on pay on delivery if you want it.</span></li>
                <li><strong>No oversold items.</strong> <span className="text-muted-foreground">Stock is held while an order waits for you, so two people can't buy the last one.</span></li>
              </ul>
            </div>
            <div className="space-y-5">
            <img src="/photos/delivery.webp" alt="A customer receiving a parcel at her door" loading="lazy" width={726} height={422} className="h-auto w-full rounded-xl object-cover" />
            <div className="rounded-xl border bg-surface-container-lowest p-6">
              <h3 className="text-lg font-bold">Coming next</h3>
              <ul className="mt-3 space-y-3 text-muted-foreground">
                <li>Courier prices and tracking at checkout</li>
                <li>Buy or connect your own domain inside the app</li>
                <li>Android and iPhone app, with sales that work without network</li>
                <li>Buying from wholesalers inside the app and listing their goods in your store</li>
              </ul>
            </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="border-y bg-surface-container-lowest">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight">Pay for what your business needs</h2>
                <p className="mt-2 text-muted-foreground">Pay monthly, or yearly and get two months free. Cancel any time.</p>
              </div>
              <div className="inline-flex rounded-lg border bg-background p-1 text-sm" role="group" aria-label="Billing period">
                {[["Monthly", false], ["Yearly", true]].map(([label, y]) => (
                  <button key={String(label)} type="button" aria-pressed={yearly === y} onClick={() => setYearly(y as boolean)}
                    className={`rounded-md px-4 py-2 font-semibold ${yearly === y ? "bg-foreground text-background" : "text-muted-foreground"}`}>{label as string}</button>
                ))}
              </div>
            </div>
            <div className="mt-10 mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
              {PLANS.map(p => (
                <div key={p.id} className={`flex flex-col rounded-xl border bg-card p-6 ${p.featured ? "ring-2 ring-accent" : ""}`}>
                  <div className="flex items-center justify-between"><h3 className="text-xl font-bold">{p.name}</h3>{p.featured && <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">Most popular</span>}</div>
                  <p className="text-sm text-muted-foreground">{p.line}</p>
                  <div className="mt-4"><span className="text-4xl font-extrabold">{naira(yearly ? p.yearly : p.monthly)}</span>{<span className="text-muted-foreground"> / {yearly ? "year" : "month"}</span>}</div>
                  <ul className="mt-5 flex-1 space-y-2 text-sm">{p.items.map(i => <li key={i} className="flex gap-2"><span aria-hidden className="font-bold">+</span><span>{i}</span></li>)}</ul>
                  <Button asChild className={`mt-6 h-11 ${p.featured ? "bg-accent text-accent-foreground" : ""}`} variant={p.featured ? "default" : "outline"}><Link to="/register">Try {p.name} free for 14 days</Link></Button>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-sm text-muted-foreground">Every new business starts with 14 days of Business, free. Prices are in naira. Paystack's own fee on online payments is separate.</p>
            <CompareTable />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10">
          <div className="grid items-center gap-8 rounded-[2rem] bg-foreground px-6 py-12 text-background md:grid-cols-[1.3fr_1fr] md:px-12">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Know another shop owner? You both get 30 days.</h2>
              <p className="mt-3 max-w-lg text-background/70">Share your referral link from the app. When the business you referred pays for its first plan, you each get 30 days added. You can earn up to 12 rewards a year.</p>
            </div>
            <div className="md:text-right"><Button asChild className="h-12 bg-accent px-7 text-base text-accent-foreground"><Link to="/register">Create your account</Link></Button></div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="text-3xl font-extrabold tracking-tight">Questions</h2>
          <div className="mt-8 divide-y border-y">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{q}<span aria-hidden className="text-xl text-muted-foreground group-open:rotate-45">+</span></summary>
                <p className="mt-2 text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-accent text-accent-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-14">
            <h2 className="max-w-lg text-3xl font-extrabold tracking-tight">Put your shop online this week.</h2>
            <Button asChild className="h-12 bg-foreground px-8 text-base text-background hover:bg-foreground/90"><Link to="/register">Start your 14-day trial</Link></Button>
          </div>
        </section>
      </main>

      <footer className="bg-foreground text-background">
        <div className="mx-auto max-w-6xl px-4 pt-14">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-accent px-6 py-8 text-accent-foreground md:flex-row md:items-center md:px-10">
            <div><h2 className="text-2xl font-extrabold tracking-tight">Your shop, online, this week.</h2><p className="mt-1 text-sm opacity-80">Try everything free for 14 days. Plans start at ₦4,500 a month.</p></div>
            <Button asChild className="h-12 bg-foreground px-7 text-base text-background hover:bg-foreground/90"><Link to="/register">Start your 14-day trial</Link></Button>
          </div>
          <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <div className="text-lg font-bold">Thousnd Business</div>
              <p className="mt-3 max-w-xs text-sm text-background/65">Stock, a website and a cash forecast for shops, wholesalers and warehouses. Built in Nigeria.</p>
              <p className="mt-4 text-sm text-background/65">A product of Thousnd Technologies.</p>
            </div>
            <FootCol title="Product" links={[["Stock and locations", "#stock"], ["Your website", "#looks"], ["Cash forecast", "#cash"], ["Tax and your accountant", "#tax"], ["Payments", "#payments"], ["Pricing", "#pricing"]]} />
            <FootCol title="Who it is for" links={[["Provisions and supermarkets", "#kinds"], ["Fashion and beauty", "#kinds"], ["Phones and gadgets", "#kinds"], ["Food sellers", "#kinds"], ["Wholesalers and warehouses", "#kinds"]]} />
            <div>
              <h3 className="text-sm font-bold">Get started</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-background/65">
                <li><Link to="/register" className="hover:text-background hover:underline">Create an account</Link></li>
                <li><Link to="/login" className="hover:text-background hover:underline">Sign in</Link></li>
                <li><a href="#faq" className="hover:text-background hover:underline">Questions</a></li>
              </ul>
              <h3 className="mt-8 text-sm font-bold">Coming next</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-background/65"><li>Your own domain</li><li>Courier rates</li><li>Android and iPhone app</li></ul>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-2 border-t border-background/15 py-6 text-xs text-background/55 sm:flex-row">
            <span>© {new Date().getFullYear()} Thousnd Technologies. All rights reserved.</span>
            <span>Prices are in naira. Paystack's own fee on online payments is separate.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
