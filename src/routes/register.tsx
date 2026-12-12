import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { registerAccount, type Challenge, type User } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AuthCard, CodeForm, home } from "./login";

const BUSINESS_TYPES = [
  { key: "PROVISIONS", label: "Provisions and supermarket" }, { key: "PHARMACY", label: "Pharmacy and chemist" }, { key: "FASHION", label: "Fashion and clothing" },
  { key: "BUILDING", label: "Building materials" }, { key: "ELECTRONICS", label: "Electronics and phones" }, { key: "WHOLESALE", label: "Wholesaler or warehouse" }, { key: "OTHER", label: "Something else" },
];

export const Route = createFileRoute("/register")({
  component: RegisterPage,
  validateSearch: (s: Record<string, unknown>): { ref?: string } => ({ ref: typeof s.ref === "string" && s.ref.length <= 30 ? s.ref : undefined }),
});

// A link from a friend is remembered, so a person who looks around first still gets credited.
function savedRef(fromLink?: string): string {
  try {
    if (fromLink) { localStorage.setItem("stockwise_ref", fromLink); return fromLink; }
    return localStorage.getItem("stockwise_ref") ?? "";
  } catch { return fromLink ?? ""; }
}

function RegisterPage() {
  const navigate = useNavigate();
  const { ref } = Route.useSearch();
  const [code] = useState(() => savedRef(ref));
  const [form, setForm] = useState({ name: "", businessName: "", email: "", password: "", businessType: "" });
  const [loading, setLoading] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try { setChallenge(await registerAccount({ ...form, businessType: form.businessType || undefined, ref: code || undefined })); }
    catch (err) { toast.error((err as Error).message); }
    finally { setLoading(false); }
  }
  function done(user: User) {
    toast.success("Your account is ready");
    navigate({ to: home(user) });
  }

  return (
    <AuthCard title="Create your account" subtitle={challenge ? "Check your email" : "Stock, orders and your own website"}>
      {challenge ? (
        <CodeForm challenge={challenge} onDone={done} onBack={() => setChallenge(null)} />
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div><Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Your name</Label>
            <Input id="name" autoComplete="name" value={form.name} onChange={set("name")} required maxLength={120} className="mt-1 h-11" /></div>
          <div><Label htmlFor="biz" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Business name</Label>
            <Input id="biz" value={form.businessName} onChange={set("businessName")} required maxLength={120} className="mt-1 h-11" /></div>
          <div><Label htmlFor="type" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">What do you sell?</Label>
            <select id="type" value={form.businessType} onChange={e => setForm({ ...form, businessType: e.target.value })} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="">Choose one (you can change it later)</option>
              {BUSINESS_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select></div>
          <div><Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Email</Label>
            <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required className="mt-1 h-11" /></div>
          <div><Label htmlFor="pw" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Password</Label>
            <Input id="pw" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} required minLength={10} className="mt-1 h-11" />
            <p className="mt-1 text-[11px] text-on-surface-variant">At least 10 characters.</p></div>
          {code && <p className="rounded-lg bg-primary/15 p-3 text-xs text-on-surface-variant">A friend sent you. When you pay for a plan, you both get 30 extra days.</p>}
          <Button type="submit" disabled={loading} className="h-11 w-full bg-accent text-accent-foreground hover:brightness-110">
            {loading ? "Creating…" : "Create account"}
          </Button>
          <div className="text-center text-xs text-on-surface-variant">Already have one? <Link to="/login" className="font-semibold text-accent underline">Sign in</Link></div>
        </form>
      )}
    </AuthCard>
  );
}
