import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";

export const app = express();

app.use(helmet());
const allowedOrigins = new Set([
  env.CLIENT_URL,
  "https://distribuidora31.vercel.app",
  "http://localhost:5173",
]);
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
if (env.NODE_ENV !== "test") app.use(morgan("dev"));

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);
