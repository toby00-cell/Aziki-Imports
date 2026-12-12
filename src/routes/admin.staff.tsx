import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser, isManager, relTime } from "@/services/api";
import { showError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/staff")({ component: StaffPage });

const ROLE_TEXT = { STAFF: "Staff", MANAGER: "Manager" } as const;

function StaffPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const user = getCurrentUser();
  const isOwner = user?.role === "OWNER_ADMIN";
  useEffect(() => { if (user && !isManager(user)) { toast.error("Owners and managers only"); navigate({ to: "/admin" }); } }, [user, navigate]);

  const { data: staff = [], isLoading } = useQuery({ queryKey: ["staff"], queryFn: api.listStaff });
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const { data: invites = [] } = useQuery({ queryKey: ["invites"], queryFn: api.listInvites });

  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"STAFF" | "MANAGER">("STAFF");
  const [selected, setSelected] = useState<string[]>([]);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["staff"] }); qc.invalidateQueries({ queryKey: ["invites"] }); };

  async function invite() {
    if (!email.trim()) { toast.error("Enter their email"); return; }
    try {
      await api.inviteMember(email.trim(), role, role === "STAFF" ? selected : []);
      setOpen(false); setEmail(""); setSelected([]); setRole("STAFF"); refresh();
      toast.success("Invitation sent. The link works for 3 days.");
    } catch (e) { showError(e); }
  }
  async function remove(id: string, name: string) {
    if (!window.confirm(`Remove ${name} from your team? Their past records stay.`)) return;
    try { await api.removeMember(id); refresh(); toast.success("Removed"); } catch (e) { showError(e); }
  }
  async function cancelInvite(id: string) {
    try { await api.revokeInvite(id); refresh(); toast.success("Invitation cancelled"); } catch (e) { showError(e); }
  }
  async function changeRole(id: string, name: string, to: "STAFF" | "MANAGER", currentIds: string[]) {
    const text = to === "MANAGER" ? `Make ${name} a manager? They will see every location.` : `Make ${name} staff? They will only see the locations you give them.`;
    if (!window.confirm(text)) return;
    try { await api.setMemberRole(id, to, to === "STAFF" ? currentIds : []); refresh(); toast.success("Role changed"); } catch (e) { showError(e); }
  }
  async function toggleLocation(userId: string, wid: string, on: boolean) {
    const u = staff.find(s => s.id === userId);
    if (!u) return;
    const next = on ? Array.from(new Set([...u.warehouseIds, wid])) : u.warehouseIds.filter(x => x !== wid);
    try { await api.updateStaffWarehouses(userId, next); refresh(); } catch (e) { showError(e); }
  }
  const toggle = (id: string) => setSelected(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);

  return (
    <AdminLayout title="Team">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-sm text-on-surface-variant">Staff only see the locations you give them. Managers see everything except billing and team settings.</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="min-h-11"><Plus className="mr-1 h-4 w-4" /> Invite someone</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Invite to your team</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Email</Label><Input className="mt-1 h-11" type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
              <div>
                <Label>Role</Label>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {([["STAFF", "Staff", "Requests stock and records sales for their locations"], ["MANAGER", "Manager", "Runs stock, items, invoices and orders"]] as const).map(([r, name, text]) => (
                    (r === "STAFF" || isOwner) && (
                      <button key={r} type="button" onClick={() => setRole(r)} className={`rounded-lg border p-3 text-left ${role === r ? "border-primary bg-primary/10" : ""}`}>
                        <div className="text-sm font-semibold">{name}</div><div className="text-xs text-on-surface-variant">{text}</div>
                      </button>
                    )
                  ))}
                </div>
              </div>
              {role === "STAFF" && (
                <div>
                  <Label>Locations they can see</Label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {warehouses.map(w => <Pill key={w.id} on={selected.includes(w.id)} onClick={() => toggle(w.id)}>{w.name}</Pill>)}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter><Button className="min-h-11" onClick={invite}>Send invitation</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {invites.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-semibold">Waiting to join</h2>
          <ul className="divide-y rounded-xl border bg-card">
            {invites.map(i => (
              <li key={i.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{i.email}</div>
                  <div className="text-xs text-on-surface-variant">{ROLE_TEXT[i.role]} · link works until {new Date(i.expiresAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</div>
                </div>
                {(i.role === "STAFF" || isOwner) && <Button variant="outline" size="sm" className="min-h-9" onClick={() => cancelInvite(i.id)}>Cancel</Button>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="mb-2 text-sm font-semibold">People</h2>
      <div className="space-y-3">
        {isLoading && <div className="skeleton h-24 w-full rounded-xl" />}
        {staff.map(s => (
          <div key={s.id} className="row-in rounded-xl border bg-card p-4">
            <div className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[40px_minmax(0,1fr)_auto]">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/25 text-sm font-bold text-on-primary-container">{s.name.slice(0, 1).toUpperCase()}</div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold">{s.name}</span>
                  <span className={`chip ${s.role === "MANAGER" ? "chip-primary" : "chip-neutral"}`}>{ROLE_TEXT[s.role as "STAFF" | "MANAGER"]}</span>
                </div>
                <div className="truncate text-xs text-on-surface-variant">{s.email}</div>
                <div className="text-xs text-on-surface-variant">{s.lastActiveAt ? `Last active ${relTime(s.lastActiveAt)}` : "Hasn't recorded anything yet"}</div>
              </div>
              <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
                {isOwner && <Button variant="outline" size="sm" className="min-h-9" onClick={() => changeRole(s.id, s.name, s.role === "MANAGER" ? "STAFF" : "MANAGER", s.warehouseIds)}>{s.role === "MANAGER" ? "Make staff" : "Make manager"}</Button>}
                {(s.role === "STAFF" || isOwner) && <Button variant="outline" size="sm" className="min-h-9 text-destructive" onClick={() => remove(s.id, s.name)}>Remove</Button>}
              </div>
            </div>
            {s.role === "STAFF" && (
              <div className="mt-3 border-t pt-3">
                <div className="mb-2 text-xs text-on-surface-variant">Can see</div>
                {warehouses.length === 0 ? <p className="text-sm text-on-surface-variant">Add a location first.</p> : (
                  <div className="flex flex-wrap gap-2">
                    {warehouses.map(w => <Pill key={w.id} on={s.warehouseIds.includes(w.id)} onClick={() => toggleLocation(s.id, w.id, !s.warehouseIds.includes(w.id))}>{w.name}</Pill>)}
                  </div>
                )}
                {s.warehouseIds.length === 0 && warehouses.length > 0 && <p className="mt-2 text-xs text-destructive">Not assigned to any location, so they can't see any stock.</p>}
              </div>
            )}
          </div>
        ))}
        {!isLoading && staff.length === 0 && (
          <div className="grid place-items-center gap-3 rounded-xl border bg-card p-12 text-center">
            <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 36 }}>group_add</span></div>
            <p className="text-base font-semibold">It's just you for now</p>
            <p className="max-w-xs text-sm text-on-surface-variant">Invite the people who sell or handle stock for you. You'll see what each of them does under Activity.</p>
            <Button onClick={() => setOpen(true)} className="mt-2 min-h-11 px-5"><Plus className="mr-1 h-4 w-4" /> Invite someone</Button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`min-h-9 rounded-full border px-3 text-sm font-medium transition ${on ? "border-primary bg-primary/20 text-foreground" : "text-on-surface-variant hover:border-outline"}`}>
      {on && <span className="mr-1">✓</span>}{children}
    </button>
  );
}
