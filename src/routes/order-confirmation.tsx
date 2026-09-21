import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { ShopLayout } from "@/components/shop-layout";
import { CheckCircle2, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/order-confirmation")({
  validateSearch: z.object({ id: z.string().optional() }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { id } = Route.useSearch();
  return (
    <ShopLayout>
      <div className="mx-auto max-w-xl py-12 text-center">
        <div className="success-pop mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-gold">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl">Thank you for your order</h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          {id ? <>Order reference <span className="num-display font-bold text-foreground">#{id.toUpperCase()}</span>. </> : null}
          A confirmation has been sent to your email.
        </p>
        <div className="mt-6 flex items-start gap-3 rounded-xl bg-card p-5 text-left shadow-soft">
          <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="text-sm">
            <div className="font-bold">The business owner has been notified</div>
            <div className="text-on-surface-variant">Your items will be prepared for delivery shortly.</div>
          </div>
        </div>
        <div className="mt-8">
          <Button asChild className="min-h-12 w-full rounded-xl text-base font-bold shadow-gold sm:w-auto sm:px-8">
            <Link to="/">Continue shopping</Link>
          </Button>
        </div>
      </div>
    </ShopLayout>
  );
}

