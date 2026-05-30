/**
 * 環境変数を取得し、設定されていない場合は例外を投げる
 */
export function getEnv(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Environment variable ${name} is not set`);
	}
	return value;
}
