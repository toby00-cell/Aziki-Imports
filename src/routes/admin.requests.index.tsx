import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatDate, getCurrentUser, nameOf, type WithdrawalRequest, type WithdrawalRequestStatus } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/requests/")({ component: RequestsPage });

function statusChip(status: WithdrawalRequestStatus) {
  switch (status) {
    case "PENDING": return "bg-amber-500/15 text-amber-700";
    case "APPROVED": return "bg-success/15 text-success";
    case "REJECTED": return "bg-destructive/15 text-destructive";
  }
}
const statusLabel: Record<WithdrawalRequestStatus, string> = {
  PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected",
};

function RequestsPage() {
  const user = getCurrentUser();
  const qc = useQueryClient();
  const isOwner = user?.role === "OWNER_ADMIN";

  const { data: requests = [], isLoading, error } = useQuery({
    queryKey: ["withdrawalRequests", isOwner ? "pending" : user?.id],
    queryFn: () => isOwner
      ? api.listPendingWithdrawalRequests()
      : api.listMyWithdrawalRequests(user!.id),
    enabled: !!user,
  });

  const [preview, setPreview] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<WithdrawalRequest | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => { if (!rejecting) setRejectNote(""); }, [rejecting]);

  async function approve(req: WithdrawalRequest) {
    if (!user) return;
    setBusyId(req.id);
    try {
      await api.approveWithdrawalRequest(req.id, user.id);
      qc.invalidateQueries();
      toast.success("Request approved and stock updated");
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusyId(null); }
  }
  async function confirmReject() {
    if (!user || !rejecting) return;
    setBusyId(rejecting.id);
    try {
      await api.rejectWithdrawalRequest(rejecting.id, user.id, rejectNote.trim());
      qc.invalidateQueries();
      toast.success("Request rejected");
      setRejecting(null);
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusyId(null); }
  }

  const title = isOwner ? "Pending withdrawal requests" : "My withdrawal requests";

  return (
    <AdminLayout title={title}>
      {!isOwner && (
        <div className="mb-4 flex justify-end">
          <Link to="/admin/requests/new" className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground shadow-sm hover:opacity-90">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
            New request
          </Link>
        </div>
      )}

      {error ? (
        <ErrorState />
      ) : isLoading ? (
        <LoadingState />
      ) : requests.length === 0 ? (
        <EmptyState isOwner={isOwner} />
      ) : (
        <ul className="space-y-3">
          {requests.map(r => (
            <li key={r.id} className="glass-card rounded-xl p-4">
              <div className="flex flex-wrap items-start gap-4">
                <button
                  type="button"
                  onClick={() => setPreview(r.receiptImage)}
                  className="shrink-0 overflow-hidden rounded-lg ring-1 ring-outline-variant transition hover:opacity-90"
                  aria-label="View full-size receipt"
                >
                  <img src={r.receiptImage} alt="Receipt" className="h-20 w-20 object-cover" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusChip(r.status)}`}>
                      {statusLabel[r.status]}
                    </span>
                    <span className="text-xs text-on-surface-variant">{formatDate(r.date)}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-foreground">
                    <span className="tabular">{r.quantity.toLocaleString()}</span> × {nameOf.product(r.productId)}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {nameOf.warehouse(r.warehouseId)} · Submitted by {nameOf.user(r.requestedBy)}
                  </div>
                  <p className="mt-2 text-sm text-foreground">{r.reason}</p>
                  {r.status === "REJECTED" && r.decisionNote && (
                    <p className="mt-1 text-xs text-destructive">Owner note: {r.decisionNote}</p>
                  )}
                  {r.status === "APPROVED" && r.decidedBy && (
                    <p className="mt-1 text-xs text-success">Approved by {nameOf.user(r.decidedBy)}</p>
                  )}
                </div>

                {isOwner && r.status === "PENDING" && (
                  <div className="flex w-full gap-2 sm:w-auto sm:flex-col">
                    <Button
                      className="h-11 flex-1 bg-success text-success-foreground hover:bg-success/90 sm:w-40 sm:flex-none"
                      disabled={busyId === r.id}
                      onClick={() => approve(r)}
                    >
                      <span className="material-symbols-outlined mr-1" style={{ fontSize: 18 }}>check</span>
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 flex-1 border-destructive/50 text-destructive hover:bg-destructive/10 sm:w-40 sm:flex-none"
                      disabled={busyId === r.id}
                      onClick={() => setRejecting(r)}
                    >
                      <span className="material-symbols-outlined mr-1" style={{ fontSize: 18 }}>close</span>
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Full-size receipt viewer */}
      <Dialog open={!!preview} onOpenChange={o => !o && setPreview(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Receipt photo</DialogTitle>
          </DialogHeader>
          {preview && <img src={preview} alt="Receipt" className="max-h-[70vh] w-full rounded-lg object-contain" />}
        </DialogContent>
      </Dialog>

      {/* Reject with optional note */}
      <Dialog open={!!rejecting} onOpenChange={o => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this request?</DialogTitle>
            <DialogDescription>
              Add an optional note the staff member will see with the rejection.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={rejectNote}
            onChange={e => setRejectNote(e.target.value)}
            placeholder="e.g. Please attach a clearer receipt, or use Warehouse B stock instead."
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmReject} disabled={busyId === rejecting?.id}>
              Reject request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

function LoadingState() {
  return <div className="grid place-items-center rounded-xl border bg-card p-12 text-sm text-on-surface-variant">Loading requests…</div>;
}
function ErrorState() {
  return <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">Could not load requests. Please refresh.</div>;
}
function EmptyState({ isOwner }: { isOwner: boolean }) {
  return (
    <div className="grid place-items-center rounded-xl border bg-card p-12 text-center">
      <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 40 }}>inbox</span>
      <p className="mt-2 text-sm font-semibold">{isOwner ? "No pending requests" : "No requests yet"}</p>
      <p className="mt-1 text-xs text-on-surface-variant">
        {isOwner ? "Staff withdrawal requests will show up here for your approval." : "Submit your first request to take stock out of a warehouse."}
      </p>
      {!isOwner && (
        <Link to="/admin/requests/new" className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
          New request
        </Link>
      )}
    </div>
  );
}
