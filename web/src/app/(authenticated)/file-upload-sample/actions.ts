"use server";

import { getImages, getSignedUrl } from "@/lib/api-client";

export async function getSignedUrlAction(
	fileName: string,
	contentType?: string,
) {
	return await getSignedUrl(fileName, contentType);
}

export async function getImagesAction() {
	return await getImages();
}
