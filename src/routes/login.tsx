import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { startLogin, verifyLoginCode, getCurrentUser, ownerBoundDevice, isManager, type Challenge, type User } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ShieldCheck, Smartphone, KeyRound } from "lucide-react";

export const Route = createFileRoute("/login")({ component: LoginPage });

export function CodeForm({ challenge, onDone, onBack }: { challenge: Challenge; onDone: (u: User) => void; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try { onDone(await verifyLoginCode(challenge.challengeId, code, remember)); }
    catch (err) { toast.error((err as Error).message); }
    finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant">
        We sent a 6-digit code to <span className="font-semibold text-foreground">{challenge.maskedEmail}</span>. It works for 5 minutes.
      </div>
      <div>
        <Label htmlFor="code" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Verification code</Label>
        <Input
          id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
          value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))}
          required className="mt-1 h-12 text-center font-mono text-xl tracking-[0.4em]"
        />
      </div>
      <label className="flex items-center gap-2 text-xs text-on-surface-variant">
        <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="h-4 w-4 accent-current" />
        Remember this device
      </label>
      <Button type="submit" disabled={loading || code.length !== 6} className="h-11 w-full bg-accent text-accent-foreground hover:brightness-110">
        {loading ? "Checking…" : "Verify and sign in"}
      </Button>
      <Button type="button" variant="outline" className="h-11 w-full" onClick={onBack}>Back</Button>
    </form>
  );
}

export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-foreground p-12 text-background lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground"><ShieldCheck className="h-5 w-5" /></span>
          <span className="font-bold leading-tight">Thousnd Business<span className="block text-xs font-normal text-background/60">by Thousnd Technologies</span></span>
        </Link>
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">Know your stock. Sell online. See your money.</h2>
          <p className="mt-3 max-w-md text-background/70">Stock counts, a website for your shop, and a cash forecast, in one place.</p>
          <img src="/shots/forecast.webp" alt="" className="mt-8 w-full max-w-lg rounded-xl border border-background/10 shadow-2xl" />
        </div>
        <p className="text-xs text-background/50">New businesses get 14 days of everything, free.</p>
      </aside>
      <main className="grid place-items-center p-6">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-6 flex items-center gap-2 font-bold lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground"><ShieldCheck className="h-5 w-5" /></span>Thousnd Business</Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{subtitle}</h1>
          <p className="mb-6 mt-1 text-sm text-on-surface-variant">{title}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

export const home = (u: User) => (isManager(u) ? "/admin" : "/admin/my");

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const u = getCurrentUser();
    if (u) navigate({ to: home(u) });
  }, [navigate]);

  function go(user: User) {
    toast.success(`Welcome, ${user.name}`);
    navigate({ to: home(user) });
  }

  async function begin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await startLogin(email, password);
      if (r.trusted) go(r.user); else setChallenge(r.challenge);
    } catch (err) {
      toast.error((err as Error).message);
      setLocked(!!ownerBoundDevice());
    } finally { setLoading(false); }
  }

  return (
    <AuthCard title="Thousnd Business" subtitle={challenge ? "Check your email" : "Sign in"}>
      {challenge ? (
        <CodeForm challenge={challenge} onDone={go} onBack={() => setChallenge(null)} />
      ) : (
        <>
          <form onSubmit={begin} className="space-y-4">
            <div>
              <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Email</Label>
              <Input id="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1 h-11" />
            </div>
            <div>
              <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Password</Label>
              <Input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required className="mt-1 h-11" />
            </div>
            <Button type="submit" disabled={loading} className="h-11 w-full bg-accent text-accent-foreground hover:brightness-110">
              {loading ? "Checking…" : "Continue"}
            </Button>
          </form>
          {locked && (
            <div className="mt-4 rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-foreground"><Smartphone className="h-3.5 w-3.5" /> Owner access is tied to the first device you signed in on</div>
              Sign in from that device. To move to a new one, contact support.
            </div>
          )}
          <div className="mt-6 flex items-center justify-center gap-1 text-xs text-on-surface-variant">
            <KeyRound className="h-3.5 w-3.5" /> New here?
            <Link to="/register" className="font-semibold text-accent underline">Create your store account</Link>
          </div>
        </>
      )}
    </AuthCard>
  );
}
