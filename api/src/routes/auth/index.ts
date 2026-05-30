import { Hono } from "hono";
import { auth } from "../../lib/auth.js";

const authRouter = new Hono();

authRouter.on(["GET", "POST"], "/*", (c) => {
	return auth.handler(c.req.raw);
});

export { authRouter };
