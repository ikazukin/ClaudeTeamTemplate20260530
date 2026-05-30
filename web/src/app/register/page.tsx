"use client";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUp } from "@/lib/auth/client";
import { useSession } from "@/lib/auth/session-context";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
	const router = useRouter();
	const { refetch } = useSession();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setError(null);

		// パスワード確認
		if (password !== confirmPassword) {
			setError("パスワードが一致しません");
			return;
		}

		// パスワードの長さチェック
		if (password.length < 8) {
			setError("パスワードは8文字以上で入力してください");
			return;
		}

		setIsLoading(true);

		try {
			const result = await signUp.email({
				email,
				password,
				name: email.split("@")[0] || "User",
			});

			if (result.error) {
				setError(result.error.message || "会員登録に失敗しました");
				return;
			}

			// 会員登録成功後、トップページにリダイレクト
			await refetch();
			router.push("/");
		} catch (err) {
			setError("予期しないエラーが発生しました");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<main className="flex min-h-screen items-center justify-center p-4">
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle>会員登録</CardTitle>
					<CardDescription>新しいアカウントを作成してください</CardDescription>
				</CardHeader>
				<form onSubmit={handleSubmit}>
					<CardContent className="space-y-4">
						{error && (
							<div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
								{error}
							</div>
						)}
						<div className="space-y-2">
							<Label htmlFor="email">メールアドレス</Label>
							<Input
								id="email"
								type="email"
								placeholder="example@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								required
								disabled={isLoading}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="password">パスワード</Label>
							<Input
								id="password"
								type="password"
								placeholder="8文字以上"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								required
								disabled={isLoading}
								minLength={8}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="confirmPassword">パスワード（確認）</Label>
							<Input
								id="confirmPassword"
								type="password"
								placeholder="パスワードを再入力"
								value={confirmPassword}
								onChange={(e) => setConfirmPassword(e.target.value)}
								required
								disabled={isLoading}
								minLength={8}
							/>
						</div>
					</CardContent>
					<CardFooter className="flex flex-col space-y-4">
						<Button type="submit" className="w-full" disabled={isLoading}>
							{isLoading ? "登録中..." : "会員登録"}
						</Button>
						<div className="text-center text-sm text-muted-foreground">
							既にアカウントをお持ちの方は{" "}
							<Link href="/login" className="text-primary underline">
								ログイン
							</Link>
						</div>
					</CardFooter>
				</form>
			</Card>
		</main>
	);
}
