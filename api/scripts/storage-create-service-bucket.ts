#!/usr/bin/env tsx

import { S3Client, CreateBucketCommand, HeadBucketCommand } from "@aws-sdk/client-s3";

// コマンドライン引数からS3設定を取得
// 引数の順序: S3_ACCESS_KEY S3_SECRET_KEY S3_REGION S3_STORAGE_URL
const S3_ACCESS_KEY = process.argv[2];
const S3_SECRET_KEY = process.argv[3];
const S3_REGION = process.argv[4];
const S3_STORAGE_URL = process.argv[5];

if (!S3_ACCESS_KEY) {
    console.error("❌ S3_ACCESS_KEY is not provided");
    console.error("Usage: tsx scripts/storage-create-service-bucket.ts <S3_ACCESS_KEY> <S3_SECRET_KEY> <S3_REGION> <S3_STORAGE_URL>");
    process.exit(1);
}

if (!S3_SECRET_KEY) {
    console.error("❌ S3_SECRET_KEY is not provided");
    console.error("Usage: tsx scripts/storage-create-service-bucket.ts <S3_ACCESS_KEY> <S3_SECRET_KEY> <S3_REGION> <S3_STORAGE_URL>");
    process.exit(1);
}

if (!S3_REGION) {
    console.error("❌ S3_REGION is not provided");
    console.error("Usage: tsx scripts/storage-create-service-bucket.ts <S3_ACCESS_KEY> <S3_SECRET_KEY> <S3_REGION> <S3_STORAGE_URL>");
    process.exit(1);
}

if (!S3_STORAGE_URL) {
    console.error("❌ S3_STORAGE_URL is not provided");
    console.error("Usage: tsx scripts/storage-create-service-bucket.ts <S3_ACCESS_KEY> <S3_SECRET_KEY> <S3_REGION> <S3_STORAGE_URL>");
    process.exit(1);
}

const BUCKET_NAME = "service";

// S3クライアントを作成
const s3Client = new S3Client({
    region: S3_REGION,
    endpoint: S3_STORAGE_URL,
    credentials: {
        accessKeyId: S3_ACCESS_KEY,
        secretAccessKey: S3_SECRET_KEY,
    },
    forcePathStyle: true, // ローカルS3互換ストレージ用
});

async function createServiceBucket() {
    console.log(`Creating bucket "${BUCKET_NAME}"...`);

    try {
        // バケットが既に存在するか確認
        try {
            await s3Client.send(
                new HeadBucketCommand({
                    Bucket: BUCKET_NAME,
                }),
            );
            console.log(`✅ Bucket "${BUCKET_NAME}" already exists. Skipping creation.`);
            return;
        } catch (error: unknown) {
            // バケットが存在しない場合は404エラーが返る（これは正常）
            if (error && typeof error === "object" && "name" in error) {
                const awsError = error as { name?: string };
                if (awsError.name !== "NotFound") {
                    throw error;
                }
            }
        }

        // バケットを作成
        await s3Client.send(
            new CreateBucketCommand({
                Bucket: BUCKET_NAME,
            }),
        );

        console.log(`✅ Bucket "${BUCKET_NAME}" created successfully.`);
    } catch (error: unknown) {
        if (error && typeof error === "object" && "name" in error) {
            const awsError = error as { name?: string; message?: string };
            // バケットが既に存在する場合のエラーを無視（冪等性の担保）
            if (
                awsError.name === "BucketAlreadyExists" ||
                awsError.name === "BucketAlreadyOwnedByYou" ||
                (awsError.message &&
                    (awsError.message.includes("already exists") ||
                        awsError.message.includes("duplicate")))
            ) {
                console.log(`✅ Bucket "${BUCKET_NAME}" already exists. Skipping creation.`);
                return;
            }
        }
        console.error("❌ Failed to create bucket:", error);
        process.exit(1);
    }
}

createServiceBucket();

