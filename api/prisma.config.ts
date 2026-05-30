import { resolve } from "node:path";
import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// DATABASE_URLが設定されていない場合のみ.env.localを読み込む
if (!process.env.DATABASE_URL) {
	const envLocalPath = resolve(process.cwd(), ".env.local");
	try {
		config({ path: envLocalPath });
	} catch {
		// .env.localが存在しない場合は無視（本番環境など）
	}
}

export default defineConfig({
	schema: "prisma/schema.prisma",
	migrations: {
		path: "prisma/migrations",
	},
	datasource: {
		url: env("DATABASE_URL"),
	},
});
