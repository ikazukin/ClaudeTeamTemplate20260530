import "dotenv/config";

import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { authRouter } from "./routes/auth/index.js";
import { imagesRouter } from "./routes/images/index.js";
import { getEnv } from "./lib/utils.js";

const app = new Hono();

app.use(
	"*",
	cors({
		origin: getEnv("TRUSTED_ORIGINS").split(","),
		allowHeaders: ["Content-Type", "Authorization"],
		allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
		credentials: true,
	}),
);

app.route("/api/auth", authRouter);
app.route("/api/images", imagesRouter);

app.get("/health", (c) => {
	return c.json({ status: "ok" });
});

const port = Number(process.env.PORT) || 3001;

serve(
	{
		fetch: app.fetch,
		port,
	},
	(info) => {
		console.log(`Hono API server running on http://localhost:${info.port}`);
	},
);
