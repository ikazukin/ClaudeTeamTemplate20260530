import { Hono } from "hono";
import { generatePutSignedUrlUsecase } from "../../lib/usecases/image/generate-put-signed-url.js";
import { getImagesUsecase } from "../../lib/usecases/image/get-images.js";
import { authMiddleware, type Variables } from "../../middleware/auth.js";

const imagesRouter = new Hono<{ Variables: Variables }>();

imagesRouter.use("*", authMiddleware);

/**
 * PUT署名付きURL生成
 * POST /api/images/signed-url
 * Body: { fileName: string; contentType?: string }
 */
imagesRouter.post("/signed-url", async (c) => {
	const user = c.get("user");

	const body = await c.req.json<{ fileName: string; contentType?: string }>();
	const { fileName, contentType } = body;

	if (!fileName) {
		return c.json({ error: "fileName is required" }, 400);
	}

	const result = await generatePutSignedUrlUsecase({
		userId: user.id,
		fileName,
		contentType,
	});

	return c.json(result);
});

/**
 * 画像一覧取得
 * GET /api/images
 */
imagesRouter.get("/", async (c) => {
	const user = c.get("user");

	const result = await getImagesUsecase({ userId: user.id });

	return c.json(result);
});

export { imagesRouter };
