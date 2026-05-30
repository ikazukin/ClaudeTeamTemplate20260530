import { createMiddleware } from "hono/factory";
import { auth } from "../lib/auth.js";

interface Variables {
	user: typeof auth.$Infer.Session.user;
	session: typeof auth.$Infer.Session.session;
}

export type { Variables };

export const authMiddleware = createMiddleware<{ Variables: Variables }>(
	async (c, next) => {
		const session = await auth.api.getSession({
			headers: c.req.raw.headers,
		});

		if (!session) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		c.set("user", session.user);
		c.set("session", session.session);

		await next();
	},
);
