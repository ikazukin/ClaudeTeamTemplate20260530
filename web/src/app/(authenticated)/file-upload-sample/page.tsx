"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/auth/session-context";
import { useEffect, useState } from "react";
import { getImagesAction, getSignedUrlAction } from "./actions";

interface Image {
	key: string;
	url: string;
	lastModified?: Date;
}

export default function FileUploadSamplePage() {
	const { data: session } = useSession();
	const [images, setImages] = useState<Image[]>([]);
	const [isUploading, setIsUploading] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	// 画像一覧を取得
	const fetchImages = async () => {
		if (!session?.user) return;

		setIsLoading(true);
		try {
			const { images: imagesData } = await getImagesAction();
			setImages(imagesData);
		} catch (error) {
			console.error("Failed to fetch images:", error);
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		if (session?.user) {
			fetchImages();
		}
	}, [session?.user]);

	// ファイルアップロード処理
	const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file || !session?.user) return;

		// 画像ファイルのみ許可
		if (!file.type.startsWith("image/")) {
			alert("画像ファイルを選択してください");
			return;
		}

		setIsUploading(true);

		try {
			// 1. 署名付きURLを取得（Content-Typeはオプション）
			const { signedUrl, key } = await getSignedUrlAction(
				file.name,
				file.type || undefined,
			);

			console.log("Signed URL received:", signedUrl);
			console.log("Key:", key);

			// 2. 署名付きURLに直接アップロード
			// Content-Typeは署名に含まれていないため、指定しなくても良い
			const uploadResponse = await fetch(signedUrl, {
				method: "PUT",
				body: file,
			});

			console.log("Upload response status:", uploadResponse.status);
			console.log("Upload response statusText:", uploadResponse.statusText);
			console.log(
				"Upload response headers:",
				Object.fromEntries(uploadResponse.headers.entries()),
			);

			if (!uploadResponse.ok) {
				const errorText = await uploadResponse.text();
				console.error("Upload failed - Full details:", {
					status: uploadResponse.status,
					statusText: uploadResponse.statusText,
					headers: Object.fromEntries(uploadResponse.headers.entries()),
					body: errorText,
					signedUrl: signedUrl.substring(0, 200) + "...", // URLの最初の200文字のみ表示
				});
				throw new Error(
					`アップロードに失敗しました: ${uploadResponse.status} ${uploadResponse.statusText}. ${errorText}`,
				);
			}

			// 3. 画像一覧を再取得
			await fetchImages();
		} catch (error) {
			console.error("Upload failed:", error);
			if (error instanceof Error) {
				alert(`アップロードに失敗しました: ${error.message}`);
			} else {
				alert("アップロードに失敗しました");
			}
		} finally {
			setIsUploading(false);
			// ファイル入力の値をリセット
			e.target.value = "";
		}
	};

	if (!session?.user) {
		return (
			<main className="flex min-h-screen flex-col items-center justify-center p-24">
				<div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
					<h1 className="text-4xl font-bold text-center mb-8">
						ファイルアップロードサンプル
					</h1>
					<p className="text-center text-muted-foreground mt-4">
						ログインして画像をアップロードしてください
					</p>
				</div>
			</main>
		);
	}

	return (
		<main className="container mx-auto p-8">
			<div className="mb-8">
				<h1 className="text-4xl font-bold mb-4">画像アップロード</h1>
				<div className="flex items-center gap-4">
					<Input
						type="file"
						accept="image/*"
						onChange={handleFileUpload}
						disabled={isUploading}
						className="max-w-xs"
					/>
					{isUploading && (
						<span className="text-sm text-muted-foreground">
							アップロード中...
						</span>
					)}
				</div>
			</div>

			{isLoading ? (
				<div className="text-center text-muted-foreground">読み込み中...</div>
			) : images.length === 0 ? (
				<div className="text-center text-muted-foreground">
					アップロードされた画像はありません
				</div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
					{images.map((image) => (
						<div
							key={image.key}
							className="relative aspect-square overflow-hidden rounded-lg border"
						>
							<img
								src={image.url}
								alt={image.key}
								className="h-full w-full object-cover"
							/>
						</div>
					))}
				</div>
			)}
		</main>
	);
}
