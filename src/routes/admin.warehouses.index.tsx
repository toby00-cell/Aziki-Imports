import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, getCurrentUser } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, MapPin, Warehouse as WIcon } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/warehouses/")({ component: WarehousesPage });

function WarehousesPage() {
  const qc = useQueryClient();
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: api.listWarehouses });
  const { data: summaries = [] } = useQuery({ queryKey: ["warehouseSummary"], queryFn: api.warehouseSummary });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const user = getCurrentUser();
  const isOwner = user?.role === "OWNER_ADMIN";

  async function add() {
    if (!name.trim() || !location.trim()) { toast.error("Fill both fields"); return; }
    await api.addWarehouse(name.trim(), location.trim());
    setName(""); setLocation(""); setOpen(false);
    qc.invalidateQueries({ queryKey: ["warehouses"] });
    qc.invalidateQueries({ queryKey: ["warehouseSummary"] });
    toast.success("Warehouse added");
  }

  return (
    <AdminLayout title="Warehouses">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Tap a warehouse to see its stock.</p>
        {isOwner && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-1 h-4 w-4" /> Add warehouse</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New warehouse</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label htmlFor="wn">Name</Label><Input id="wn" value={name} onChange={e => setName(e.target.value)} placeholder="Warehouse D" /></div>
                <div><Label htmlFor="wl">Location</Label><Input id="wl" value={location} onChange={e => setLocation(e.target.value)} placeholder="Abuja" /></div>
              </div>
              <DialogFooter><Button onClick={add}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {warehouses.map(w => {
          const s = summaries.find(x => x.warehouse.id === w.id);
          return (
            <Link key={w.id} to="/admin/warehouses/$id" params={{ id: w.id }} className="rounded-xl border bg-card p-4 shadow-sm transition hover:shadow-md">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/20 text-on-primary-container"><WIcon className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{w.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="h-3 w-3" /> {w.location}</div>
                </div>
              </div>
              {s && (
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div><div className="text-xs text-muted-foreground">Products</div><div className="text-lg font-bold">{s.productCount}</div></div>
                  <div><div className="text-xs text-muted-foreground">Units</div><div className="text-lg font-bold">{s.totalUnits.toLocaleString()}</div></div>
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </AdminLayout>
  );
}
