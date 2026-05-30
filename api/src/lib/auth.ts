import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { bearer } from "better-auth/plugins";
import { prisma } from "./prisma.js";
import { getEnv } from "./utils.js";

export const auth = betterAuth({
	database: prismaAdapter(prisma, {
		provider: "postgresql",
	}),
	plugins: [bearer()],
	emailAndPassword: {
		enabled: true,
	},
	secret: getEnv("BETTER_AUTH_SECRET"),
	baseURL: getEnv("BETTER_AUTH_URL"),
	trustedOrigins: getEnv("TRUSTED_ORIGINS").split(","),
});
