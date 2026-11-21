import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import {
  ShieldCheck, Warehouse, Users, Bell, WifiOff, Store,
  ArrowRight, CheckCircle2, Truck, ShoppingCart, CreditCard,
  ChevronDown, LayoutDashboard, BookOpen, Menu, X,
} from "lucide-react";

export const Route = createFileRoute("/")({ component: AboutPage });

const WAVE_A = [
  { icon: Warehouse, title: "Multi-warehouse visibility", desc: "See combined and per-warehouse stock in real time, no matter how many locations your business runs." },
  { icon: Users, title: "Staff request & approval", desc: "Staff submit withdrawal requests with a receipt photo. Only an Owner/Admin can approve and release stock." },
  { icon: Bell, title: "Real-time alerts", desc: "Low-stock and unusual-withdrawal alerts come from real thresholds and historical averages, not placeholders." },
];
const WAVE_B = [
  { icon: ShieldCheck, title: "Permanent transaction log", desc: "Every import, withdrawal, sale, and reconciliation is written as an immutable record. There is no route to edit or delete it." },
  { icon: WifiOff, title: "Offline-first PWA", desc: "Withdrawals recorded without signal are queued locally and synced automatically the moment connectivity returns." },
  { icon: Store, title: "Storefront & payments", desc: "A public storefront reads live combined stock and checks out through Paystack, with stock locked atomically at order time." },
];
const STEPS = [
  { n: "01", title: "Record", desc: "Imports and direct withdrawals are logged by the Owner/Admin against a specific warehouse." },
  { n: "02", title: "Request & approve", desc: "Staff submit a request with a receipt photo; stock only moves once it's approved." },
  { n: "03", title: "Track & reconcile", desc: "Alerts flag anomalies automatically; physical counts reconcile against the system record." },
  { n: "04", title: "Sell online", desc: "The same stock powers a public storefront with live availability and Paystack checkout." },
];
const NAV_LINKS = [
  { to: "/shop", label: "Shop", icon: ShoppingCart },
  { to: "/checkout", label: "Checkout", icon: CreditCard },
];
const PRODUCT_MENU = [
  { icon: LayoutDashboard, title: "Dashboard", desc: "One view of stock value and activity" },
  { icon: Warehouse, title: "Multi-warehouse", desc: "Control stock across locations" },
  { icon: Users, title: "Staff approvals", desc: "Requests reviewed before stock moves" },
  { icon: Bell, title: "Real-time alerts", desc: "Low-stock and unusual withdrawals" },
];
const WHY_MENU = [
  { icon: BookOpen, title: "Our story", desc: "The theft that started this project", href: "#story" },
  { icon: ShieldCheck, title: "How it works", desc: "From warehouse floor to ledger", href: "#how" },
  { icon: Store, title: "Live demo", desc: "See it running on your own stock", href: "#demo" },
];
const FOOTER_COLS = [
  { heading: "Product", links: [["Shop", "/shop"], ["Checkout", "/checkout"], ["Request a demo", "#demo"]] },
  { heading: "How it works", links: [["Record", "#how"], ["Request & approve", "#how"], ["Track & reconcile", "#how"]] },
  { heading: "Company", links: [["Why StockWise", "#story"], ["Contact", "#demo"]] },
];

function Blob({ className }: { className: string }) {
  return <div className={`pointer-events-none absolute rounded-full blur-3xl ${className}`} aria-hidden="true" />;
}

function DashboardMock() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#171311] p-5 shadow-[0_30px_70px_-28px_rgba(0,0,0,0.5)]">
      <div className="mb-4 text-xs font-bold text-[#F4F1EA]">Dashboard</div>
      <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl bg-[#211C18] p-3.5">
          <div className="text-[10px] font-bold tracking-wide text-[#9A9384]">TOTAL ITEMS</div>
          <div className="mt-1 text-xl font-extrabold text-[#F8F6F0]">8,214</div>
          <div className="mt-1 text-[10px] font-semibold text-emerald-400">+12% vs last month</div>
        </div>
        <div className="rounded-xl bg-primary p-3.5">
          <div className="text-[10px] font-bold tracking-wide text-primary-foreground/70">TOTAL VALUE</div>
          <div className="mt-1 text-xl font-extrabold text-primary-foreground">₦48.6M</div>
          <div className="mt-1 text-[10px] font-semibold text-primary-foreground/70">Updated just now</div>
        </div>
        <div className="rounded-xl bg-[#211C18] p-3.5">
          <div className="text-[10px] font-bold tracking-wide text-[#9A9384]">PENDING</div>
          <div className="mt-1 text-xl font-extrabold text-[#F8F6F0]">3</div>
          <div className="mt-1 text-[10px] font-semibold text-[#9A9384]">Staff requests</div>
        </div>
      </div>
      <div className="rounded-xl bg-[#211C18] p-3.5">
        <div className="mb-2.5 text-[10px] font-bold tracking-wide text-[#9A9384]">WAREHOUSES</div>
        {[["Lagos Mega-Hub", 78], ["Ikeja Distribution", 80], ["Port Harcourt Terminal", 76]].map(([name, pct]) => (
          <div key={name as string} className="mb-2.5 last:mb-0">
            <div className="mb-1 flex justify-between text-[12px] text-[#E7E3D9]"><span>{name}</span><span className="text-[#9A9384]">{pct}%</span></div>
            <div className="h-1.5 rounded-full bg-[#2E2823]"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${pct}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Zoho-style asymmetric feature section: big blob-backed headline on one
 * side, a loose 2x2 grid of icon+heading+paragraph pairs on the other —
 * no card borders, just breathing room. */
function FeatureSection({ eyebrow, title, items, blobClass, reverse = false }: {
  eyebrow: string; title: string; items: typeof WAVE_A; blobClass: string; reverse?: boolean;
}) {
  return (
    <div className={`mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:items-center ${reverse ? "lg:[direction:rtl]" : ""}`}>
      <div className={`relative ${reverse ? "lg:[direction:ltr]" : ""}`}>
        <Blob className={blobClass} />
        <div className="relative">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{eyebrow}</div>
          <h2 className="mt-4 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">{title}</h2>
          <div className="mt-5 h-1 w-14 rounded-full bg-primary" />
        </div>
      </div>
      <div className={`grid gap-x-10 gap-y-9 sm:grid-cols-2 ${reverse ? "lg:[direction:ltr]" : ""}`}>
        {items.map(({ icon: Icon, title, desc }) => (
          <div key={title}>
            <Icon className="h-7 w-7 text-primary" strokeWidth={1.75} />
            <h3 className="mt-3 text-[15px] font-bold text-foreground">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function NavDropdown({ label, items }: { label: string; items: { icon: any; title: string; desc: string; href?: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative hidden sm:block" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className="flex items-center gap-1 text-sm font-semibold text-foreground/80 transition hover:text-foreground">
        {label} <ChevronDown className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-1/2 top-full w-[380px] -translate-x-1/2 pt-3">
          <div className="grid grid-cols-2 gap-1 rounded-2xl border border-outline-variant bg-white p-3 shadow-2xl">
            {items.map(({ icon: Icon, title, desc, href }) => (
              <a key={title} href={href ?? "#"} className="group rounded-xl p-3 transition hover:bg-surface-container-low">
                <Icon className="h-5 w-5 text-primary" strokeWidth={1.75} />
                <div className="mt-2 text-[13.5px] font-bold text-foreground">{title}</div>
                <div className="mt-0.5 text-xs leading-snug text-on-surface-variant">{desc}</div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AboutPage() {
  const [form, setForm] = useState({ name: "", company: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in every field so we know how to help.");
      return;
    }
    setSubmitted(true);
    toast.success("Thanks, we'll be in touch shortly.");
  }

  return (
    <div className="bg-background">
      {/* NAV — light bar with real hover mega-menus, plus a working mobile menu */}
      <div className="sticky top-0 z-30 border-b border-outline-variant bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-10">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-extrabold text-foreground">
            <Truck className="h-6 w-6 text-primary" /> StockWise
          </Link>
          <div className="hidden items-center gap-8 sm:flex">
            <NavDropdown label="Product" items={PRODUCT_MENU} />
            <NavDropdown label="Why StockWise" items={WHY_MENU} />
            {NAV_LINKS.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex items-center gap-1.5 text-sm font-semibold text-foreground/80 transition hover:text-foreground">
                <Icon className="h-4 w-4" /> {label}
              </Link>
            ))}
            <a href="#demo" className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110">
              Request a demo
            </a>
          </div>
          <div className="flex items-center gap-3 sm:hidden">
            <a href="#demo" className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
              Demo
            </a>
            <button aria-label="Toggle menu" onClick={() => setMobileOpen(v => !v)} className="grid h-9 w-9 place-items-center rounded-lg border border-outline-variant text-foreground">
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-outline-variant bg-background px-4 pb-5 pt-3 sm:hidden">
            <div className="mb-1 mt-2 text-xs font-bold uppercase tracking-wide text-on-surface-variant">Product</div>
            {PRODUCT_MENU.map(({ icon: Icon, title, href }) => (
              <a key={title} href={href ?? "#dashboard"} onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 py-2.5 text-[15px] font-semibold text-foreground">
                <Icon className="h-4 w-4 text-primary" /> {title}
              </a>
            ))}
            <div className="mb-1 mt-3 text-xs font-bold uppercase tracking-wide text-on-surface-variant">Why StockWise</div>
            {WHY_MENU.map(({ icon: Icon, title, href }) => (
              <a key={title} href={href} onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 py-2.5 text-[15px] font-semibold text-foreground">
                <Icon className="h-4 w-4 text-primary" /> {title}
              </a>
            ))}
            <div className="mt-3 border-t border-outline-variant pt-3">
              {NAV_LINKS.map(({ to, label, icon: Icon }) => (
                <Link key={to} to={to} onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 py-2.5 text-[15px] font-semibold text-foreground">
                  <Icon className="h-4 w-4 text-primary" /> {label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* HERO + embedded lead form */}
      <section className="relative overflow-hidden bg-[#FBEAE0] px-4 pb-20 pt-12 sm:px-10">
        <div className="relative mx-auto max-w-6xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-3.5 py-1.5 text-xs font-semibold text-foreground/80">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live system, built on real warehouse data
          </div>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-[3.4rem]">
            Know exactly where every unit of stock went, and <span className="text-primary">who moved it.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-on-surface-variant">
            StockWise gives import and distribution businesses a permanent, accountable record of every stock movement across every warehouse, built from a real case of warehouse theft that went undetected for months.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#demo" className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110">
              Request a demo
            </a>
            <Link to="/shop" className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-foreground/80 px-6 text-sm font-bold text-foreground transition hover:bg-foreground hover:text-background">
              Visit the shop <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* big browser-frame dashboard + overlapping phone mockup */}
        <div className="relative mx-auto mt-14 max-w-6xl">
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl">
            <div className="flex items-center gap-1.5 border-b border-outline-variant bg-surface-container-low px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-3 rounded-full border border-outline-variant bg-white px-3 py-1 text-[11px] text-on-surface-variant">stockwise.app/admin</span>
            </div>
            <div className="flex">
              <div className="hidden w-14 flex-shrink-0 flex-col items-center gap-5 bg-[#171311] py-5 sm:flex">
                <Truck className="h-5 w-5 text-primary" />
                <LayoutDashboard className="h-4 w-4 text-white/40" />
                <Warehouse className="h-4 w-4 text-white/40" />
                <Users className="h-4 w-4 text-white/40" />
                <Bell className="h-4 w-4 text-white/40" />
              </div>
              <div className="flex-1 p-5 sm:p-7">
                <div className="text-sm font-bold text-foreground">Dashboard</div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-sm">
                    <div className="text-[10px] font-bold tracking-wide text-on-surface-variant">TOTAL ITEMS</div>
                    <div className="mt-1 text-2xl font-extrabold text-foreground">8,214</div>
                    <div className="mt-1 text-[11px] font-semibold text-emerald-600">+12% vs last month</div>
                  </div>
                  <div className="rounded-xl bg-primary p-4 shadow-sm">
                    <div className="text-[10px] font-bold tracking-wide text-primary-foreground/70">TOTAL VALUE</div>
                    <div className="mt-1 text-2xl font-extrabold text-primary-foreground">₦48.6M</div>
                    <div className="mt-1 text-[11px] font-semibold text-primary-foreground/70">Updated just now</div>
                  </div>
                  <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-sm">
                    <div className="text-[10px] font-bold tracking-wide text-on-surface-variant">PENDING</div>
                    <div className="mt-1 text-2xl font-extrabold text-foreground">3</div>
                    <div className="mt-1 text-[11px] font-semibold text-on-surface-variant">Staff requests</div>
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-outline-variant bg-white p-4 shadow-sm">
                  <div className="mb-3 text-[10px] font-bold tracking-wide text-on-surface-variant">WAREHOUSES</div>
                  {[["Lagos Mega-Hub", 78], ["Ikeja Distribution", 80], ["Port Harcourt Terminal", 76]].map(([name, pct]) => (
                    <div key={name as string} className="mb-3 last:mb-0">
                      <div className="mb-1 flex justify-between text-[12.5px] text-foreground"><span>{name}</span><span className="text-on-surface-variant">{pct}%</span></div>
                      <div className="h-1.5 rounded-full bg-surface-container-low"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* phone mockup, overlapping bottom-right — real device proportions */}
          <div className="absolute -bottom-12 right-4 hidden h-[360px] w-[176px] rounded-[34px] border-[7px] border-[#171311] bg-[#171311] shadow-2xl sm:block lg:right-10">
            <div className="relative h-full w-full overflow-hidden rounded-[27px] bg-white">
              {/* notch */}
              <div className="absolute left-1/2 top-0 z-10 h-5 w-20 -translate-x-1/2 rounded-b-xl bg-[#171311]" />
              <div className="bg-[#171311] px-3 pb-2 pt-6 text-center text-[10px] font-bold text-white">Dashboard</div>
              <div className="space-y-2 p-2.5">
                <div className="rounded-lg border border-outline-variant bg-white p-2.5">
                  <div className="text-[8px] font-bold text-on-surface-variant">TOTAL ITEMS</div>
                  <div className="text-base font-extrabold text-foreground">8,214</div>
                </div>
                <div className="rounded-lg bg-primary p-2.5">
                  <div className="text-[8px] font-bold text-primary-foreground/70">TOTAL VALUE</div>
                  <div className="text-base font-extrabold text-primary-foreground">₦48.6M</div>
                </div>
                <div className="rounded-lg border border-outline-variant bg-white p-2.5">
                  <div className="text-[8px] font-bold text-on-surface-variant">PENDING</div>
                  <div className="text-base font-extrabold text-foreground">3</div>
                </div>
              </div>
              {/* home indicator */}
              <div className="absolute bottom-2 left-1/2 h-1 w-16 -translate-x-1/2 rounded-full bg-[#171311]/20" />
            </div>
          </div>
        </div>

        <div className="relative mx-auto mt-24 grid max-w-6xl grid-cols-1 gap-6 border-t border-black/10 pt-8 sm:grid-cols-3 sm:mt-16">
          {[
            ["₦10M+", "Lost to one undetected warehouse theft: the case that started this project"],
            ["0", "Edit or delete routes on the stock ledger: every movement is permanent, by design"],
            ["17", "Real defects found and fixed through hands-on testing of the live system"],
          ].map(([stat, desc]) => (
            <div key={stat as string}>
              <div className="text-3xl font-extrabold text-primary">{stat}</div>
              <div className="mt-1.5 text-sm text-on-surface-variant">{desc}</div>
            </div>
          ))}
        </div>

        {/* lead-capture form, as its own light card below the fold of the hero */}
        <div id="demo" className="relative mx-auto mt-16 max-w-2xl rounded-2xl border border-black/10 bg-white p-7 shadow-xl">
          <h2 className="text-lg font-bold text-foreground">Request a demo</h2>
          <p className="mt-1.5 text-sm text-on-surface-variant">Tell us about your warehouses, we'll set up a walkthrough with sample data modeled on how your business actually moves stock.</p>
          {submitted ? (
            <div className="mt-6 flex flex-col items-start gap-3">
              <CheckCircle2 className="h-8 w-8 text-primary" />
              <h3 className="text-base font-bold text-foreground">Thanks, {form.name.split(" ")[0]}.</h3>
              <p className="text-sm text-on-surface-variant">We've got your details for {form.company} and will reach out shortly.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input id="name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Jane Doe" className="mt-1.5 h-11" />
              </div>
              <div>
                <Label htmlFor="company">Company</Label>
                <Input id="company" required value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder="Your business name" className="mt-1.5 h-11" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="jane@company.com" className="mt-1.5 h-11" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="msg">Tell us about your warehouses</Label>
                <Textarea id="msg" required rows={3} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Number of warehouses, current process, biggest pain point" className="mt-1.5" />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="h-11 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground hover:brightness-110">
                  Request a demo
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* FEATURE WAVE A — blob left, breathable pairs right */}
      <section className="overflow-hidden px-4 py-24 sm:px-10">
        <FeatureSection
          eyebrow="Run the business"
          title="Manage every warehouse from one place"
          items={WAVE_A}
          blobClass="-left-10 -top-10 h-64 w-64 bg-amber-100/70"
        />
      </section>

      {/* FEATURE WAVE B — mirrored, light tinted background */}
      <section className="overflow-hidden bg-surface-container-low px-4 py-24 sm:px-10">
        <FeatureSection
          eyebrow="Stay protected"
          title="Built around accountability"
          items={WAVE_B}
          blobClass="-right-10 -top-10 h-64 w-64 bg-primary/15"
          reverse
        />
      </section>

      {/* DASHBOARD SHOWCASE */}
      <section className="overflow-hidden px-4 py-24 sm:px-10">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center">
          <div className="relative">
            <Blob className="-left-16 top-0 h-56 w-56 bg-amber-100/70" />
            <div className="relative">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">See it at a glance</div>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">
                One dashboard. Every warehouse. <span className="text-primary">No surprises.</span>
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-on-surface-variant">
                Owners and admins get a single view of total stock value, pending staff requests, and recent activity across every warehouse the business runs, the same view that replaced a paper notebook for the business this was built for.
              </p>
              <a href="#demo" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-bold text-background transition hover:brightness-110">
                Talk to us about your warehouses <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
          <DashboardMock />
        </div>
      </section>

      {/* THE STORY */}
      <section id="story" className="relative overflow-hidden bg-surface-container-low px-4 py-24 sm:px-10">
        <Blob className="left-1/2 top-0 h-72 w-72 -translate-x-1/2 bg-primary/10" />
        <div className="relative mx-auto max-w-3xl text-center">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Why this exists</div>
          <h2 className="mt-4 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">
            An apprentice stole over <span className="text-primary">₦10 million</span> in stock before anyone noticed.
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-on-surface-variant">
            There was no record precise enough to catch it early, or to prove afterward who was responsible. StockWise exists to close exactly that gap: a permanent log of every movement, a single authorized point of entry, and a staff approval workflow that makes quiet theft far harder to hide.
          </p>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="px-4 py-24 sm:px-10">
        <div className="mx-auto max-w-6xl text-center">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">How it works</div>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">
            From warehouse floor to balance sheet, every step accounted for.
          </h2>
          <div className="mt-14 grid gap-10 text-left sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ n, title, desc }, i) => (
              <div key={n} className="relative">
                <div className="text-sm font-extrabold text-primary">{n}</div>
                <h3 className="mt-2.5 text-[15px] font-bold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{desc}</p>
                {i < STEPS.length - 1 && <ArrowRight className="absolute -right-5 top-1 hidden h-4 w-4 text-outline-variant lg:block" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING CTA — light banner, two-tone headline, like Zoho's */}
      <section className="bg-amber-50 px-4 py-14 sm:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <h2 className="text-2xl font-extrabold leading-tight text-foreground sm:text-[28px]">
            See StockWise running on <span className="text-primary">your own stock.</span>
          </h2>
          <div className="flex flex-shrink-0 flex-wrap gap-3">
            <a href="#demo" className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110">
              Request a demo
            </a>
            <Link to="/shop" className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-foreground px-6 text-sm font-bold text-foreground transition hover:bg-foreground hover:text-background">
              Visit the shop <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#171311] px-4 py-16 sm:px-10">
        <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-lg font-extrabold text-[#F4F1EA]"><Truck className="h-5 w-5 text-primary" /> StockWise</div>
            <p className="mt-3 max-w-[220px] text-sm leading-relaxed text-[#8A8376]">Built on a real case of multi-warehouse import stock accountability.</p>
          </div>
          {FOOTER_COLS.map(col => (
            <div key={col.heading}>
              <div className="text-sm font-bold text-[#F4F1EA]">{col.heading}</div>
              <div className="mt-3 flex flex-col gap-2.5">
                {col.links.map(([label, href]) => (
                  href.startsWith("/")
                    ? <Link key={label} to={href} className="text-sm text-[#9A9384] transition hover:text-[#F4F1EA]">{label}</Link>
                    : <a key={label} href={href} className="text-sm text-[#9A9384] transition hover:text-[#F4F1EA]">{label}</a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-12 max-w-6xl border-t border-white/10 pt-6 text-xs text-[#6B6459]">
          © 2026 StockWise · Lagos · Port Harcourt
        </div>
      </footer>
    </div>
  );
}
