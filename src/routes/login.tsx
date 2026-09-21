import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  startLogin, verifyLoginCode, getCurrentUser, isTrustedDevice,
  ownerBoundDevice, getDeviceId, releaseOwnerDevice,
  type LoginChallenge, type User,
} from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ShieldCheck, Smartphone, KeyRound } from "lucide-react";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("owner@import.co");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [challenge, setChallenge] = useState<LoginChallenge | null>(null);
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [ownerLocked, setOwnerLocked] = useState(false);

  useEffect(() => {
    const u = getCurrentUser();
    if (u) navigate({ to: u.role === "OWNER_ADMIN" ? "/admin" : "/admin/my" });
    const bound = ownerBoundDevice();
    setOwnerLocked(!!bound && bound !== getDeviceId());
  }, [navigate]);

  function go(user: User) {
    toast.success(`Welcome, ${user.name}`);
    navigate({ to: user.role === "OWNER_ADMIN" ? "/admin" : "/admin/my" });
  }

  async function beginLogin(em: string, pw: string) {
    setLoading(true);
    try {
      const ch = await startLogin(em, pw);
      if (isTrustedDevice(ch.userId)) {
        // Trusted device: skip the code prompt.
        go(await verifyLoginCode(ch.challengeId, ch.devCode, true));
        return;
      }
      setChallenge(ch);
      setCode("");
      toast.info(`Verification code sent to ${ch.maskedEmail}`);
    } catch (err) {
      toast.error((err as Error).message);
      const bound = ownerBoundDevice();
      setOwnerLocked(!!bound && bound !== getDeviceId());
    } finally { setLoading(false); }
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setLoading(true);
    try {
      go(await verifyLoginCode(challenge.challengeId, code, remember));
    } catch (err) {
      toast.error((err as Error).message);
    } finally { setLoading(false); }
  }

  return (
    <div className="grid min-h-screen navy-dotted place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-8 text-card-foreground shadow-modal">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-foreground">
            {challenge ? <KeyRound className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
          </div>
          <div className="mt-3 text-lg font-bold text-foreground">Aziki Imports</div>
          <div className="text-xs text-on-surface-variant">
            {challenge ? "Two-factor verification" : "Stock system sign in"}
          </div>
        </div>

        {!challenge ? (
          <>
            <form action="javascript:void(0)" onSubmit={e => { e.preventDefault(); beginLogin(email, password); }} className="space-y-4">
              <div>
                <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Email</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1 h-11" />
              </div>
              <div>
                <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Password</Label>
                <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required className="mt-1 h-11" />
              </div>
              <Button type="submit" disabled={loading} className="h-11 w-full bg-accent text-accent-foreground hover:brightness-110">
                {loading ? "Checking…" : "Continue"}
              </Button>
            </form>

            {ownerLocked && (
              <div className="mt-4 rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant">
                <div className="mb-2 flex items-center gap-1.5 font-semibold text-foreground">
                  <Smartphone className="h-3.5 w-3.5" /> Owner access is locked to a registered device
                </div>
                This device is not the owner's registered device. Staff can still sign in here.
                <button
                  type="button"
                  onClick={() => { releaseOwnerDevice(); setOwnerLocked(false); toast.success("Owner device registration cleared (demo)"); }}
                  className="mt-2 block font-semibold text-accent underline"
                >
                  Reset owner device (demo)
                </button>
              </div>
            )}

            <div className="mt-6 space-y-2">
              <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">Or quick sign in</div>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" disabled={loading || ownerLocked} onClick={() => { setEmail("owner@import.co"); setPassword("owner-demo-pass"); beginLogin("owner@import.co", "owner-demo-pass"); }} className="h-11">
                  Owner
                </Button>
                <Button type="button" variant="outline" disabled={loading} onClick={() => { setEmail("staff@import.co"); setPassword("staff-demo-pass"); beginLogin("staff@import.co", "staff-demo-pass"); }} className="h-11">
                  Staff
                </Button>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant">
                A 6-digit code is required on new devices.
              </div>
            </div>
          </>
        ) : (
          <form action="javascript:void(0)" onSubmit={submitCode} className="space-y-4">
            <div className="rounded-lg bg-surface-container-low p-3 text-[11px] text-on-surface-variant">
              We sent a 6-digit code to <span className="font-semibold text-foreground">{challenge.maskedEmail}</span>.
              <div className="mt-1">Demo code: <span className="font-mono font-bold text-foreground">{challenge.devCode}</span></div>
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
              {loading ? "Verifying…" : "Verify & sign in"}
            </Button>
            <Button type="button" variant="outline" className="h-11 w-full" onClick={() => setChallenge(null)}>
              Back
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}