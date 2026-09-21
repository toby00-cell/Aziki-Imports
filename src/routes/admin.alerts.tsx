import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { api, nameOf, relTime } from "@/services/api";
import { Button } from "@/components/ui/button";
import { AlertTriangle, PackageMinus, CheckCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/alerts")({ component: AlertsPage });

function AlertsPage() {
  const qc = useQueryClient();
  const { data: alerts = [] } = useQuery({ queryKey: ["alerts"], queryFn: api.listAlerts });

  async function markReviewed(id: string) {
    await api.markAlertReviewed(id);
    qc.invalidateQueries({ queryKey: ["alerts"] });
    toast.success("Marked as reviewed");
  }

  const active = alerts.filter(a => !a.reviewed);
  const reviewed = alerts.filter(a => a.reviewed);

  return (
    <AdminLayout title="Alerts">
      <p className="mb-4 text-sm text-muted-foreground">Low stock and unusual withdrawals flagged for review.</p>

      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Needs review ({active.length})</h2>
      <div className="space-y-2">
        {active.length === 0 && <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">All clear.</div>}
        {active.map(a => <AlertRow key={a.id} a={a} onReview={markReviewed} />)}
      </div>

      {reviewed.length > 0 && (
        <>
          <h2 className="mt-8 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reviewed</h2>
          <div className="space-y-2 opacity-70">
            {reviewed.map(a => <AlertRow key={a.id} a={a} />)}
          </div>
        </>
      )}
    </AdminLayout>
  );
}

function AlertRow({ a, onReview }: { a: { id: string; type: string; message: string; warehouseId?: string; productId?: string; timestamp: string; reviewed: boolean }; onReview?: (id: string) => void }) {
  const Icon = a.type === "LOW_STOCK" ? PackageMinus : AlertTriangle;
  const color = a.type === "LOW_STOCK" ? "bg-warn/15 text-warn-foreground" : "bg-destructive/15 text-destructive";
  return (
    <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-3 sm:p-4">
      <div className={`grid h-10 w-10 place-items-center rounded-full ${color}`}><Icon className="h-5 w-5" /></div>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{a.message}</div>
        <div className="text-xs text-muted-foreground">
          {a.warehouseId && <>{nameOf.warehouse(a.warehouseId)} · </>}
          {a.productId && <>{nameOf.product(a.productId)} · </>}
          {relTime(a.timestamp)}
        </div>
      </div>
      {!a.reviewed && onReview && (
        <Button variant="outline" size="sm" onClick={() => onReview(a.id)}><CheckCheck className="mr-1 h-4 w-4" /> Reviewed</Button>
      )}
    </div>
  );
}
