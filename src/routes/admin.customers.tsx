import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { api, formatMoney, type Customer } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { showError } from "@/lib/errors";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/customers")({ component: CustomersPage });

const empty = { name: "", company: "", phone: "", email: "", address: "" };

function CustomersPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data: customers = [], isLoading } = useQuery({ queryKey: ["customers", q], queryFn: () => api.listCustomers(q.trim()) });
  const [form, setForm] = useState<typeof empty | null>(null);
  const [editing, setEditing] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty, v: string) => setForm(f => ({ ...(f ?? empty), [k]: v }));

  async function save() {
    if (!form?.name.trim()) { toast.error("Add a name"); return; }
    setBusy(true);
    try {
      await api.saveCustomer({ name: form.name.trim(), company: form.company.trim() || null, phone: form.phone.trim() || null,
        email: form.email.trim() || null, address: form.address.trim() || null }, editing);
      qc.invalidateQueries({ queryKey: ["customers"] }); toast.success("Saved"); setForm(null); setEditing(undefined);
    } catch (e) { showError(e); } finally { setBusy(false); }
  }
  async function remove(c: Customer) {
    if (!confirm(`Delete ${c.name}? Their invoices stay as they were sent.`)) return;
    try { await api.deleteCustomer(c.id); qc.invalidateQueries({ queryKey: ["customers"] }); } catch (e) { showError(e); }
  }

  return (
    <AdminLayout title="Customers">
      <div className="max-w-2xl space-y-4">
        {form ? (
          <section className="space-y-2 rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="font-semibold">{editing ? "Edit customer" : "New customer"}</h2>
            <Input className="h-11" placeholder="Name" value={form.name} onChange={e => set("name", e.target.value)} />
            <Input className="h-11" placeholder="Business name (optional)" value={form.company} onChange={e => set("company", e.target.value)} />
            <Input className="h-11" placeholder="Phone" inputMode="tel" value={form.phone} onChange={e => set("phone", e.target.value)} />
            <Input className="h-11" placeholder="Email" type="email" value={form.email} onChange={e => set("email", e.target.value)} />
            <Input className="h-11" placeholder="Address" value={form.address} onChange={e => set("address", e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-11" onClick={() => { setForm(null); setEditing(undefined); }}>Cancel</Button>
              <Button className="h-11" disabled={busy} onClick={save}>Save</Button>
            </div>
          </section>
        ) : (
          <div className="flex gap-2">
            <Input className="h-11" placeholder="Search customers" value={q} onChange={e => setQ(e.target.value)} />
            <Button className="h-11 shrink-0" onClick={() => { setForm(empty); setEditing(undefined); }}>Add</Button>
          </div>
        )}
        {isLoading ? <div className="skeleton h-24 w-full rounded-xl" /> : customers.length === 0 ? (
          <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">No customers yet. They are also easy to add while writing an invoice.</p>
        ) : (
          <ul className="space-y-2">
            {customers.map(c => (
              <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-sm">
                <div className="min-w-0"><div className="truncate font-semibold">{c.name}{c.company ? ` · ${c.company}` : ""}</div>
                  <div className="truncate text-xs text-muted-foreground">{[c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}</div>
                  {c.owes > 0 && <div className="text-xs font-semibold text-destructive">Owes {formatMoney(c.owes)}</div>}</div>
                <div className="flex shrink-0 gap-3 text-sm">
                  <button className="underline" onClick={() => { setEditing(c.id); setForm({ name: c.name, company: c.company ?? "", phone: c.phone ?? "", email: c.email ?? "", address: c.address ?? "" }); }}>Edit</button>
                  <button className="text-destructive underline" onClick={() => remove(c)}>Delete</button>
                </div>
              </li>))}
          </ul>
        )}
      </div>
    </AdminLayout>
  );
}
