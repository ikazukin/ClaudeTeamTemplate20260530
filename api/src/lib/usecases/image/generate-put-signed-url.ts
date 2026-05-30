import { generatePutSignedUrl } from "../../storage.js";

interface GeneratePutSignedUrlInput {
	userId: string;
	fileName: string;
	contentType?: string;
}

interface GeneratePutSignedUrlOutput {
	signedUrl: string;
	key: string;
}

export async function generatePutSignedUrlUsecase(
	input: GeneratePutSignedUrlInput,
): Promise<GeneratePutSignedUrlOutput> {
	const key = `${input.userId}/${input.fileName}`;
	return await generatePutSignedUrl(key, input.contentType);
}
