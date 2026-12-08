import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { acceptInvite } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AuthCard } from "./login";

export const Route = createFileRoute("/accept-invite")({
  validateSearch: (s: Record<string, unknown>) => ({ token: typeof s.token === "string" ? s.token : "" }),
  component: AcceptPage,
});

function AcceptPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await acceptInvite(token, name, password);
      toast.success("You've joined. Sign in to continue.");
      navigate({ to: "/login" });
    } catch (err) { toast.error((err as Error).message); }
    finally { setLoading(false); }
  }

  if (!token) return <AuthCard title="Invitation" subtitle="This link is incomplete">
    <p className="text-sm text-on-surface-variant">Open the link from your invitation email again.</p></AuthCard>;

  return (
    <AuthCard title="Join your team" subtitle="Set up your account">
      <form onSubmit={submit} className="space-y-4">
        <div><Label htmlFor="n" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Your name</Label>
          <Input id="n" value={name} onChange={e => setName(e.target.value)} required maxLength={120} className="mt-1 h-11" /></div>
        <div><Label htmlFor="p" className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Password</Label>
          <Input id="p" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required minLength={10} className="mt-1 h-11" />
          <p className="mt-1 text-[11px] text-on-surface-variant">New here: choose a password of at least 10 characters. Already have an account: enter your current password.</p></div>
        <Button type="submit" disabled={loading} className="h-11 w-full bg-accent text-accent-foreground hover:brightness-110">{loading ? "Joining…" : "Join"}</Button>
        <div className="text-center text-xs"><Link to="/login" className="text-accent underline">Back to sign in</Link></div>
      </form>
    </AuthCard>
  );
}
