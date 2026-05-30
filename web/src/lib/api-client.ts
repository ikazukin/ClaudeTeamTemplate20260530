import { cookies } from "next/headers";

const API_BASE_URL = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";

async function getSessionToken(): Promise<string> {
	const cookieStore = await cookies();
	const token = cookieStore.get("better-auth.session_token")?.value;
	if (!token) {
		throw new Error("Unauthorized");
	}
	return token;
}

async function fetchWithAuth(
	path: string,
	init?: RequestInit,
): Promise<Response> {
	const token = await getSessionToken();
	return fetch(`${API_BASE_URL}${path}`, {
		...init,
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${token}`,
			...(init?.headers as Record<string, string>),
		},
	});
}

interface GetSignedUrlResponse {
	signedUrl: string;
	key: string;
}

interface GetImagesResponse {
	images: Array<{ key: string; url: string; lastModified?: Date }>;
}

export async function getSignedUrl(
	fileName: string,
	contentType?: string,
): Promise<GetSignedUrlResponse> {
	const response = await fetchWithAuth("/api/images/signed-url", {
		method: "POST",
		body: JSON.stringify({ fileName, contentType }),
	});

	if (!response.ok) {
		throw new Error(`Failed to get signed URL: ${response.statusText}`);
	}

	return response.json() as Promise<GetSignedUrlResponse>;
}

export async function getImages(): Promise<GetImagesResponse> {
	const response = await fetchWithAuth("/api/images");

	if (!response.ok) {
		throw new Error(`Failed to get images: ${response.statusText}`);
	}

	return response.json() as Promise<GetImagesResponse>;
}
