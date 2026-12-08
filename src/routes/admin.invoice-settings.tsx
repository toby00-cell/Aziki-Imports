import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { showError } from "@/lib/errors";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/invoice-settings")({ component: SettingsPage });

function SettingsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["invoice-settings"], queryFn: api.getInvoiceSettings });
  const [f, setF] = useState<Record<string, string>>({});
  const [vatDefault, setVatDefault] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data || ready) return;
    setF({ prefix: data.prefix, businessName: data.businessName ?? "", address: data.address ?? "", phone: data.phone ?? "", email: data.email ?? "",
      taxId: data.taxId ?? "", bankName: data.bankName ?? "", accountName: data.accountName ?? "", accountNumber: data.accountNumber ?? "",
      vat: String(data.vatRateBp / 100), dueDays: String(data.dueDays), terms: data.terms ?? "" });
    setVatDefault(data.vatDefault); setReady(true);
  }, [data, ready]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF(x => ({ ...x, [k]: e.target.value }));
  const text = (k: string) => f[k]?.trim() || null;

  async function save() {
    const vat = Math.round(Number(f.vat) * 100); const days = Number(f.dueDays);
    if (!Number.isFinite(vat) || vat < 0 || vat > 5000) { toast.error("Check the VAT rate"); return; }
    if (!Number.isInteger(days) || days < 0) { toast.error("Check the days until due"); return; }
    setBusy(true);
    try {
      qc.setQueryData(["invoice-settings"], await api.saveInvoiceSettings({ prefix: f.prefix.trim().toUpperCase(), businessName: text("businessName"), address: text("address"),
        phone: text("phone"), email: text("email"), taxId: text("taxId"), bankName: text("bankName"), accountName: text("accountName"),
        accountNumber: text("accountNumber"), vatRateBp: vat, vatDefault, dueDays: days, terms: text("terms") }));
      toast.success("Saved");
    } catch (e) { showError(e); } finally { setBusy(false); }
  }
  if (!data) return <AdminLayout title="Invoice settings"><div className="skeleton h-40 w-full rounded-xl" /></AdminLayout>;
  const field = (k: string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div><Label className="text-xs">{label}</Label><Input className="h-11" value={f[k] ?? ""} onChange={set(k)} {...props} /></div>);

  return (
    <AdminLayout title="Invoice settings">
      <div className="max-w-2xl space-y-4">
        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">On every invoice</h2>
          {field("businessName", "Business name")}{field("address", "Address")}{field("phone", "Phone", { inputMode: "tel" })}
          {field("email", "Email", { type: "email" })}{field("taxId", "Tax ID (optional)")}
        </section>
        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">Bank details for transfers</h2>
          {field("bankName", "Bank")}{field("accountName", "Account name")}{field("accountNumber", "Account number (10 digits)", { inputMode: "numeric", maxLength: 10 })}
        </section>
        <section className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="font-semibold">Numbers, VAT and terms</h2>
          {field("prefix", "Invoice number starts with", { maxLength: 8 })}
          <div className="text-xs text-muted-foreground">The next invoice will be {(data.prefix)}-{String(data.nextNumber).padStart(4, "0")}.</div>
          {field("vat", "VAT rate (%)", { inputMode: "decimal" })}
          <label className="flex items-center justify-between gap-3 text-sm"><span>Add VAT to new invoices by default</span><Switch checked={vatDefault} onCheckedChange={setVatDefault} /></label>
          {field("dueDays", "Days until an invoice is due", { inputMode: "numeric" })}
          {field("terms", "Terms shown at the bottom (optional)")}
        </section>
        <Button className="h-12 w-full" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</Button>
      </div>
    </AdminLayout>
  );
}
