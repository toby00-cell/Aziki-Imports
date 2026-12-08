import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser, isManager } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";

import { Plus, Users } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/staff")({ component: StaffPage });

function StaffPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const user = getCurrentUser();
  useEffect(() => { if (user && !isManager(user)) { toast.error("Owners and managers only"); navigate({ to: "/admin" }); } }, [user, navigate]);

  const { data: staff = [] } = useQuery({ queryKey: ["staff"], queryFn: api.listStaff });
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });

  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"STAFF" | "MANAGER">("STAFF");
  const [selected, setSelected] = useState<string[]>([]);

  async function invite() {
    if (!email.trim()) { toast.error("Enter their email"); return; }
    try {
      await api.inviteMember(email.trim(), role, role === "STAFF" ? selected : []);
      setOpen(false); setEmail(""); setSelected([]); setRole("STAFF");
      toast.success("Invitation sent. The link works for 3 days.");
    } catch (e) { toast.error((e as Error).message); }
  }
  async function remove(id: string, name: string) {
    if (!window.confirm(`Remove ${name}? Their past records stay.`)) return;
    try { await api.removeMember(id); qc.invalidateQueries({ queryKey: ["staff"] }); toast.success("Removed"); }
    catch (e) { toast.error((e as Error).message); }
  }
  function toggle(id: string) { setSelected(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]); }

  async function updateAssign(userId: string, wid: string, checked: boolean) {
    const u = staff.find(s => s.id === userId);
    if (!u) return;
    const next = checked ? Array.from(new Set([...u.warehouseIds, wid])) : u.warehouseIds.filter(x => x !== wid);
    await api.updateStaffWarehouses(userId, next);
    qc.invalidateQueries({ queryKey: ["staff"] });
  }

  return (
    <AdminLayout title="Team">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Staff can only view stock for warehouses they are assigned to.</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-1 h-4 w-4" /> Invite someone</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Invite to your team</DialogTitle></DialogHeader>
            <div className="space-y-3">
                            <div><Label>Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
              <div>
                <Label>Role</Label>
                <div className="mt-2 flex gap-2">
                  {([["STAFF", "Staff: records stock requests"], ["MANAGER", "Manager: runs stock, items and orders"]] as const).map(([r, text]) => (
                    <button key={r} type="button" onClick={() => setRole(r)} className={`flex-1 rounded-lg border p-2 text-left text-xs ${role === r ? "border-primary bg-primary/10 font-semibold" : ""}`}>{text}</button>
                  ))}
                </div>
              </div>
              {role === "STAFF" && <div>
                <Label>Assign to warehouses</Label>
                <div className="mt-2 space-y-2">
                  {warehouses.map(w => (
                    <label key={w.id} className="flex items-center gap-2 text-sm">
                      <Checkbox checked={selected.includes(w.id)} onCheckedChange={() => toggle(w.id)} />
                      {w.name} <span className="text-muted-foreground">— {w.location}</span>
                    </label>
                  ))}
                </div>
              </div>}
            </div>
            <DialogFooter><Button onClick={invite}>Send invitation</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {staff.map(s => (
          <div key={s.id} className="row-in rounded-xl border bg-card p-4 shadow-sm transition hover:shadow-md">
            <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/20 text-on-primary-container"><Users className="h-5 w-5" /></div>
              <div className="min-w-0">
                <div className="truncate font-semibold">{s.name}</div>
                <div className="truncate text-xs text-muted-foreground">{s.email}</div>
              </div>
              <div className="flex items-center gap-2"><span className="chip chip-neutral">{s.role === "MANAGER" ? "Manager" : "Staff"}</span><Button variant="outline" size="sm" onClick={() => remove(s.id, s.name)}>Remove</Button></div>
            </div>
            {s.role === "STAFF" && <div className="mt-3 border-t pt-3">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Assigned warehouses</div>
              <div className="flex flex-wrap gap-3">
                {warehouses.map(w => (
                  <label key={w.id} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={s.warehouseIds.includes(w.id)} onCheckedChange={c => updateAssign(s.id, w.id, !!c)} />
                    {w.name}
                  </label>
                ))}
              </div>
            </div>}
          </div>
        ))}
        {staff.length === 0 && (
          <div className="grid place-items-center gap-3 rounded-xl border bg-card p-12 text-center shadow-sm">
            <div className="empty-halo"><span className="material-symbols-outlined" style={{ fontSize: 36 }}>group_add</span></div>
            <p className="text-base font-semibold text-foreground">No staff yet</p>
            <p className="max-w-xs text-sm text-on-surface-variant">Invite teammates by email. Staff can request stock for their warehouses.</p>
            <Button onClick={() => setOpen(true)} className="mt-2 h-11 bg-accent px-5 text-accent-foreground hover:opacity-90"><Plus className="mr-1 h-4 w-4" /> Invite someone</Button>
          </div>
        )}
      </div>

    </AdminLayout>
  );
}
