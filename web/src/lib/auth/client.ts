"use client";

const API_BASE_URL =
	process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";
const AUTH_BASE = `${API_BASE_URL}/api/auth`;

export const signIn = {
	email: async ({
		email,
		password,
	}: {
		email: string;
		password: string;
	}) => {
		const res = await fetch(`${AUTH_BASE}/sign-in/email`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, password }),
			credentials: "include",
		});
		if (!res.ok) {
			const data = await res.json().catch(() => ({}));
			return {
				error: {
					message:
						(data as { message?: string }).message ?? "ログインに失敗しました",
				},
			};
		}
		return { data: await res.json() };
	},
};

export const signUp = {
	email: async ({
		email,
		password,
		name,
	}: {
		email: string;
		password: string;
		name: string;
	}) => {
		const res = await fetch(`${AUTH_BASE}/sign-up/email`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email, password, name }),
			credentials: "include",
		});
		if (!res.ok) {
			const data = await res.json().catch(() => ({}));
			return {
				error: {
					message:
						(data as { message?: string }).message ?? "会員登録に失敗しました",
				},
			};
		}
		return { data: await res.json() };
	},
};

export async function signOut(): Promise<void> {
	await fetch(`${AUTH_BASE}/sign-out`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({}),
		credentials: "include",
	});
}
