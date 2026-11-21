import { createFileRoute, Link } from "@tanstack/react-router";
import { ShopLayout } from "@/components/shop-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import {
  ShieldCheck, Warehouse, Users, Bell, WifiOff, Store,
  ArrowRight, CheckCircle2, TrendingUp,
} from "lucide-react";

export const Route = createFileRoute("/about")({ component: AboutPage });

const FEATURES = [
  { icon: ShieldCheck, title: "Permanent transaction log", desc: "Every import, withdrawal, sale, and reconciliation is written as an immutable record. No route to edit or delete it exists — by design." },
  { icon: Warehouse, title: "Multi-warehouse visibility", desc: "See combined and per-warehouse stock in real time, no matter how many locations your business runs." },
  { icon: Users, title: "Staff request & approval", desc: "Staff submit withdrawal requests with a receipt photo. Only an Owner/Admin can approve and release stock." },
  { icon: Bell, title: "Real-time alerts", desc: "Low-stock and unusual-withdrawal alerts are generated from real thresholds and historical averages, not static placeholders." },
  { icon: WifiOff, title: "Offline-first PWA", desc: "Withdrawals recorded without signal are queued locally and synced automatically the moment connectivity returns." },
  { icon: Store, title: "Storefront & payments", desc: "A public storefront reads live combined stock and checks out through Paystack, with stock locked atomically at order time." },
];

const STEPS = [
  { n: "01", title: "Record", desc: "Imports and direct withdrawals are logged by the Owner/Admin against a specific warehouse." },
  { n: "02", title: "Request & approve", desc: "Staff submit a request with a receipt photo; stock only moves once it's approved." },
  { n: "03", title: "Track & reconcile", desc: "Alerts flag anomalies automatically; physical counts reconcile against the system record." },
  { n: "04", title: "Sell online", desc: "The same stock powers a public storefront with live availability and Paystack checkout." },
];

function DashboardMock({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`rounded-2xl border border-outline-variant bg-[#171311] p-5 shadow-gold ${compact ? "max-w-sm" : ""}`}>
      <div className="mb-4 text-xs font-bold text-[#F4F1EA]">Dashboard</div>
      <div className="mb-3 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-[#211C18] p-3.5">
          <div className="text-[10px] font-bold tracking-wide text-[#9A9384]">TOTAL ITEMS</div>
          <div className="font-display mt-1 text-xl font-extrabold text-[#F8F6F0]">8,214</div>
          <div className="mt-1 text-[10px] font-semibold text-emerald-400">+12% vs last month</div>
        </div>
        <div className="rounded-xl bg-primary p-3.5">
          <div className="text-[10px] font-bold tracking-wide text-primary-foreground/70">TOTAL VALUE</div>
          <div className="font-display mt-1 text-xl font-extrabold text-primary-foreground">₦48.6M</div>
          <div className="mt-1 text-[10px] font-semibold text-primary-foreground/70">Updated just now</div>
        </div>
        <div className="rounded-xl bg-[#211C18] p-3.5">
          <div className="text-[10px] font-bold tracking-wide text-[#9A9384]">PENDING</div>
          <div className="font-display mt-1 text-xl font-extrabold text-[#F8F6F0]">3</div>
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

function AboutPage() {
  const [form, setForm] = useState({ name: "", company: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in every field so we know how to help.");
      return;
    }
    setSubmitted(true);
    toast.success("Thanks — we'll be in touch shortly.");
  }

  return (
    <ShopLayout>
      <div className="-mx-4 -mt-2 space-y-20 pb-16 sm:-mx-6">
        {/* HERO */}
        <section className="bg-[#171311] px-4 pb-14 pt-10 sm:px-10">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Multi-warehouse stock management</div>
              <h1 className="font-display mt-4 text-4xl font-extrabold leading-[1.1] text-[#F8F6F0] sm:text-5xl">
                Know exactly where every unit of stock went, and who moved it.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#C9C3B5]">
                StockWise gives import and distribution businesses a permanent, accountable record of every stock movement across every warehouse, built from a real case of warehouse theft that went undetected for months.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#contact" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-gold transition hover:brightness-110">
                  Request a demo <ArrowRight className="h-4 w-4" />
                </a>
                <Link to="/" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 text-sm font-bold text-[#F4F1EA] transition hover:border-white/50">
                  Visit the shop
                </Link>
              </div>
            </div>
            <div className="hidden justify-self-end lg:block"><DashboardMock /></div>
          </div>

          {/* stats */}
          <div className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-6 border-t border-white/10 pt-8 sm:grid-cols-3">
            {[
              ["₦10M+", "Lost to one undetected warehouse theft: the case that started this project"],
              ["0", "Edit or delete routes on the stock ledger: every movement is permanent, by design"],
              ["17", "Real defects found and fixed through hands-on testing of the live system"],
            ].map(([stat, desc]) => (
              <div key={stat as string}>
                <div className="font-display text-3xl font-extrabold text-primary">{stat}</div>
                <div className="mt-1.5 text-sm text-[#9A9384]">{desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section className="px-4 sm:px-10">
          <div className="mx-auto max-w-6xl">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Built around accountability</div>
            <h2 className="font-display mt-3 max-w-xl text-3xl font-extrabold text-foreground">
              Every feature exists to answer one question: who moved this stock, and why?
            </h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="group rounded-2xl border border-outline-variant bg-card p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-card">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* DASHBOARD SHOWCASE */}
        <section className="bg-surface-container-low px-4 py-16 sm:px-10">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">See it at a glance</div>
              <h2 className="font-display mt-3 text-3xl font-extrabold text-foreground">One dashboard. Every warehouse. No surprises.</h2>
              <p className="mt-4 text-sm leading-relaxed text-on-surface-variant">
                Owners and admins get a single view of total stock value, pending staff requests, and recent activity across every warehouse the business runs: the same view that replaced a paper notebook for the business this was built for.
              </p>
              <a href="#contact" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-bold text-background transition hover:brightness-110">
                Talk to us about your warehouses <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <DashboardMock />
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="px-4 sm:px-10">
          <div className="mx-auto max-w-6xl">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">How it works</div>
            <h2 className="font-display mt-3 text-3xl font-extrabold text-foreground">
              From warehouse floor to balance sheet, every step accounted for.
            </h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ n, title, desc }, i) => (
                <div key={n} className="relative">
                  <div className="font-display text-sm font-extrabold text-primary">{n}</div>
                  <h3 className="mt-2.5 text-base font-bold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{desc}</p>
                  {i < STEPS.length - 1 && (
                    <ArrowRight className="absolute -right-5 top-1 hidden h-4 w-4 text-outline-variant lg:block" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="bg-[#171311] px-4 py-16 sm:px-10">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Let's talk</div>
              <h2 className="font-display mt-3 text-3xl font-extrabold text-[#F8F6F0]">
                See StockWise running on your own stock.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#C9C3B5]">
                Tell us about your warehouses and we'll set up a walkthrough with sample data modeled on how your business actually moves stock.
              </p>
              <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#C9C3B5]">
                <TrendingUp className="h-4 w-4 text-primary" /> Built on a real multi-warehouse import business
              </div>
            </div>

            {submitted ? (
              <div className="flex flex-col items-start justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-8">
                <CheckCircle2 className="h-8 w-8 text-primary" />
                <h3 className="text-lg font-bold text-[#F8F6F0]">Thanks, {form.name.split(" ")[0]}.</h3>
                <p className="text-sm text-[#C9C3B5]">We've got your details for {form.company} and will reach out shortly.</p>
              </div>
            ) : (
              <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="name" className="text-[#E7E3D9]">Full name</Label>
                  <Input id="name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="mt-1.5 h-11 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]" />
                </div>
                <div>
                  <Label htmlFor="company" className="text-[#E7E3D9]">Company</Label>
                  <Input id="company" required value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder="Your business name" className="mt-1.5 h-11 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]" />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="email" className="text-[#E7E3D9]">Email</Label>
                  <Input id="email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1.5 h-11 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]" />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="msg" className="text-[#E7E3D9]">Tell us about your warehouses</Label>
                  <Textarea id="msg" required rows={4} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Number of warehouses, current process, biggest pain point" className="mt-1.5 border-white/15 bg-white/5 text-[#F4F1EA] placeholder:text-[#8A8376]" />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" className="h-12 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground hover:brightness-110">
                    Request a demo
                  </Button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </ShopLayout>
  );
}
