import type { InvoiceState } from "@/services/api";

export const STATE_LABEL: Record<InvoiceState, { text: string; cls: string }> = {
  DRAFT: { text: "Draft", cls: "chip chip-neutral" },
  SENT: { text: "Unpaid", cls: "chip chip-neutral" },
  PART_PAID: { text: "Part paid", cls: "chip chip-warn" },
  OVERDUE: { text: "Overdue", cls: "chip chip-danger" },
  PAID: { text: "Paid", cls: "chip chip-success" },
  VOID: { text: "Void", cls: "chip chip-danger" },
};
