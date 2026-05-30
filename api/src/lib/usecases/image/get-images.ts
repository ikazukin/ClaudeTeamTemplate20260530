import { listObjectsByPrefix } from "../../storage.js";

interface GetImagesInput {
	userId: string;
}

interface GetImagesOutput {
	images: Array<{ key: string; url: string; lastModified?: Date }>;
}

export async function getImagesUsecase(
	input: GetImagesInput,
): Promise<GetImagesOutput> {
	const prefix = `${input.userId}/`;
	const images = await listObjectsByPrefix(prefix);
	return { images };
}
