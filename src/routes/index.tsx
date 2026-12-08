import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getCurrentUser } from "@/services/api";
import { Button } from "@/components/ui/button";
import { home } from "./login";

export const Route = createFileRoute("/")({ component: Landing });

function Landing() {
  const navigate = useNavigate();
  useEffect(() => { const u = getCurrentUser(); if (u) navigate({ to: home(u) }); }, [navigate]);
  return (
    <div className="grid min-h-screen place-items-center bg-surface p-6">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">StockWise</h1>
        <p className="mt-3 text-on-surface-variant">Know what you have in stock, and sell it online with your own website. Customers order and pay, and your stock updates by itself.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild className="h-11 bg-accent px-6 text-accent-foreground"><Link to="/register">Create your account</Link></Button>
          <Button asChild variant="outline" className="h-11 px-6"><Link to="/login">Sign in</Link></Button>
        </div>
      </div>
    </div>
  );
}
