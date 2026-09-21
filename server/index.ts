import "dotenv/config";
import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { catalogRouter } from "./routes/catalog";
import { transactionsRouter } from "./routes/transactions";
import { requestsRouter } from "./routes/requests";
import { alertsRouter } from "./routes/alerts";
import { reconciliationRouter } from "./routes/reconciliation";
import { staffRouter } from "./routes/staff";
import { ordersRouter } from "./routes/orders";
import { notificationsRouter } from "./routes/notifications";

const app = express();

app.use(cors()); // TODO Phase 2: restrict origin to the real frontend URL before deploying
app.use(express.json({ limit: "5mb" })); // receipt photos come through as base64 for now

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRouter);
// More specific routers must be registered BEFORE catalogRouter, since
// catalogRouter is mounted broadly at "/api" with its own requireAuth gate —
// Express matches by path prefix in registration order, so mounting it
// first would silently intercept every other /api/* route, including the
// ones (like /api/orders/public/*) that are meant to be public.
app.use("/api/transactions", transactionsRouter);
app.use("/api/requests", requestsRouter);
app.use("/api/alerts", alertsRouter);
app.use("/api/reconciliation", reconciliationRouter);
app.use("/api/staff", staffRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api", catalogRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});