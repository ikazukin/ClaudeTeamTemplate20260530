import { defineConfig } from "vitest/config";
import path from "path";
import dotenv from "dotenv";

// .env.localファイルを読み込む
dotenv.config({ path: ".env.local" });

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
	},
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
});

