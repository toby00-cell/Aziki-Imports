import { toast } from "sonner";

/** Shows an API error. If the plan is the reason, offers the plans page. */
export function showError(e: unknown) {
  const err = e as Error & { upgrade?: boolean };
  if (err.upgrade) toast.error(err.message, { action: { label: "See plans", onClick: () => window.location.assign("/admin/billing") } });
  else toast.error(err.message || "Something went wrong");
}
