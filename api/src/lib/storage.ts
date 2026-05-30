import {
	GetObjectCommand,
	ListObjectsV2Command,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnv } from "./utils.js";

export const BUCKET_NAME = "service";

/**
 * ブラウザ向け署名付き URL に使用するエンドポイントを返す
 * ホスト名にドットが含まれない場合（rustfs など Docker サービス名）は localhost に置き換える
 * 本番環境のような実際のドメイン名はそのまま使用する
 */
function getPublicEndpoint(): string {
	const url = new URL(getEnv("S3_STORAGE_URL"));
	if (!url.hostname.includes(".")) {
		url.hostname = "localhost";
	}
	return url.toString();
}

/**
 * ファイルアップロード用の署名付きURLを生成（PUT操作）
 * フロント側からこのURLにPUTリクエストを送信してファイルをアップロードする
 * @param key S3オブジェクトのキー（パス）
 * @param contentType コンテンツタイプ（オプション）
 * @returns 署名付きURLとキー
 */
export async function generatePutSignedUrl(
	key: string,
	contentType?: string,
): Promise<{ signedUrl: string; key: string }> {
	const s3Client = new S3Client({
		endpoint: getPublicEndpoint(),
		region: getEnv("S3_REGION"),
		credentials: {
			accessKeyId: getEnv("S3_ACCESS_KEY"),
			secretAccessKey: getEnv("S3_SECRET_KEY"),
		},
		forcePathStyle: true,
	});

	const command = new PutObjectCommand({
		Bucket: BUCKET_NAME,
		Key: key,
		...(contentType && { ContentType: contentType }),
	});

	const signedUrl = await getSignedUrl(s3Client, command, {
		expiresIn: 900, // 15分有効
	});

	return { signedUrl, key };
}

/**
 * ファイル取得用の署名付きURLを生成（GET操作）
 * フロント側でこのURLを使用してファイルを取得・表示する
 * @param key S3オブジェクトのキー（パス）
 * @returns 署名付きURL
 */
export async function generateGetSignedUrl(key: string): Promise<string> {
	const s3Client = new S3Client({
		region: getEnv("S3_REGION"),
		endpoint: getPublicEndpoint(),
		credentials: {
			accessKeyId: getEnv("S3_ACCESS_KEY"),
			secretAccessKey: getEnv("S3_SECRET_KEY"),
		},
		forcePathStyle: true,
	});

	const command = new GetObjectCommand({
		Bucket: BUCKET_NAME,
		Key: key,
	});

	const signedUrl = await getSignedUrl(s3Client, command, {
		expiresIn: 900, // 15分有効
	});

	return signedUrl;
}

/**
 * 指定されたプレフィックス配下のオブジェクト一覧を取得
 * 各オブジェクトの署名付きURLも生成して返す
 * @param prefix プレフィックス（パス）
 * @returns ファイル情報の配列（各ファイルに署名付きURLを含む）
 */
export async function listObjectsByPrefix(
	prefix: string,
): Promise<Array<{ key: string; url: string; lastModified?: Date }>> {
	try {
		const s3Client = new S3Client({
			region: getEnv("S3_REGION"),
			endpoint: getEnv("S3_STORAGE_URL"),
			credentials: {
				accessKeyId: getEnv("S3_ACCESS_KEY"),
				secretAccessKey: getEnv("S3_SECRET_KEY"),
			},
			forcePathStyle: true,
		});

		const command = new ListObjectsV2Command({
			Bucket: BUCKET_NAME,
			Prefix: prefix,
		});

		const response = await s3Client.send(command);

		// 各オブジェクトの署名付きURLを生成
		const objectsWithKeys = (response.Contents || []).filter(
			(object): object is typeof object & { Key: string } =>
				Boolean(object.Key),
		);

		const files = await Promise.all(
			objectsWithKeys.map(async (object) => {
				const signedUrl = await generateGetSignedUrl(object.Key);
				return {
					key: object.Key,
					url: signedUrl,
					lastModified: object.LastModified,
				};
			}),
		);

		return files;
	} catch (error) {
		console.error("Error in listObjectsByPrefix:", error);
		if (error instanceof Error) {
			throw new Error(`Failed to list objects: ${error.message}`);
		}
		throw error;
	}
}
