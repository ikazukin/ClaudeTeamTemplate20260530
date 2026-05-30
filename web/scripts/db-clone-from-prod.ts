#!/usr/bin/env tsx

import { execSync } from "child_process";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

/**
 * コマンドライン引数をパースする
 */
function parseArgs(): {
    prodUrl?: string;
    toUrl?: string;
} {
    const args = process.argv.slice(2);
    const result: { prodUrl?: string; toUrl?: string } = {};

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        const nextArg = args[i + 1];

        if (arg === "--prod-url" && nextArg) {
            result.prodUrl = nextArg;
            i++; // 次の引数をスキップ
        } else if (arg === "--to-url" && nextArg) {
            result.toUrl = nextArg;
            i++; // 次の引数をスキップ
        }
    }

    return result;
}

// コマンドライン引数をパース
const args = parseArgs();

// コマンドライン引数から取得
const PROD_DATABASE_URL = args.prodUrl;
const TO_DATABASE_URL = args.toUrl;

if (!PROD_DATABASE_URL) {
    console.error("❌ --prod-url is not set");
    console.error(
        "Usage: tsx scripts/db-clone-from-prod.ts --prod-url <PROD_DATABASE_URL> --to-url <TO_DATABASE_URL>",
    );
    process.exit(1);
}

if (!TO_DATABASE_URL) {
    console.error("❌ --to-url is not set");
    console.error(
        "Usage: tsx scripts/db-clone-from-prod.ts --prod-url <PROD_DATABASE_URL> --to-url <TO_DATABASE_URL>",
    );
    process.exit(1);
}

// 安全性チェック: 本番とコピー先のURLが異なることを確認
if (PROD_DATABASE_URL === TO_DATABASE_URL) {
    console.error("❌ エラー: 本番環境とコピー先のデータベースURLが同じです！");
    console.error("   これは危険です。スクリプトを中断します。");
    process.exit(1);
}

console.log("✅ 安全性チェック: 本番環境とコピー先のデータベースURLが異なることを確認しました");

// 一時ファイルのパスを生成
const tempDir = os.tmpdir();
const dumpFile = path.join(tempDir, `prod_full_${randomUUID()}.dump`);

try {
    console.log("🗑️  コピー先データベースのpublicスキーマをリセット中...");

    // publicスキーマを削除（pg_dumpの--cleanで再作成される）
    execSync(`psql "${TO_DATABASE_URL}" -c "DROP SCHEMA IF EXISTS public CASCADE;"`, {
        stdio: "inherit",
    });

    console.log("📥 本番データベースからpublicスキーマのスキーマとデータをダンプ中...");

    // pg_dumpで本番データベースのpublicスキーマのみをダンプ
    // --clean --if-exists: スキーマとオブジェクトのDROP/CREATE文を含める
    execSync(
        `pg_dump "${PROD_DATABASE_URL}" --schema=public --no-owner --no-privileges --no-tablespaces --clean --if-exists --file="${dumpFile}"`,
        {
            stdio: "inherit",
        },
    );

    console.log("📤 コピー先データベースにスキーマとデータをインポート中...");

    // 一時的なSQLファイルを作成（ダンプファイルの読み込みと権限設定を含む）
    const importSqlFile = path.join(tempDir, `import_${randomUUID()}.sql`);
    const importSql = `SET session_replication_role = replica;
\\i ${dumpFile}
SET session_replication_role = DEFAULT;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
`;
    fs.writeFileSync(importSqlFile, importSql);

    try {
        // ダンプファイルをコピー先データベースにインポート（スキーマとデータの両方）
        // ON_ERROR_STOP=0でエラーが発生しても続行できるようにする
        execSync(`psql "${TO_DATABASE_URL}" -v ON_ERROR_STOP=0 -f "${importSqlFile}"`, {
            stdio: "inherit",
        });
    } finally {
        // 一時SQLファイルを削除
        if (fs.existsSync(importSqlFile)) {
            fs.unlinkSync(importSqlFile);
        }
    }

    console.log("✅ 本番データベースからコピー先データベースへのコピーが完了しました！");
} catch (error) {
    console.error("❌ エラーが発生しました:", error);
    process.exit(1);
} finally {
    // 一時ファイルを削除
    if (fs.existsSync(dumpFile)) {
        fs.unlinkSync(dumpFile);
        console.log(`🧹 一時ファイルを削除しました: ${dumpFile}`);
    }
}

