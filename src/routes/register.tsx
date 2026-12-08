import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { registerAccount, type Challenge, type User } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AuthCard, CodeForm, home } from "./login";

export const Route = createFileRoute("/register")({ component: RegisterPage });

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", businessName: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try { setChallenge(await registerAccount(form)); }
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
          <div><Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Email</Label>
            <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required className="mt-1 h-11" /></div>
          <div><Label htmlFor="pw" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Password</Label>
            <Input id="pw" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} required minLength={10} className="mt-1 h-11" />
            <p className="mt-1 text-[11px] text-on-surface-variant">At least 10 characters.</p></div>
          <Button type="submit" disabled={loading} className="h-11 w-full bg-accent text-accent-foreground hover:brightness-110">
            {loading ? "Creating…" : "Create account"}
          </Button>
          <div className="text-center text-xs text-on-surface-variant">Already have one? <Link to="/login" className="font-semibold text-accent underline">Sign in</Link></div>
        </form>
      )}
    </AuthCard>
  );
}
