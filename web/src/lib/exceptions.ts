/**
 * 基底例外クラス
 */
export class AppError extends Error {
	constructor(message: string) {
		super(message);
		this.name = this.constructor.name;
	}
}

/**
 * リソースが見つからない場合の例外
 */
export class NotFoundError extends AppError {
	constructor(resource: string) {
		super(`${resource} not found`);
	}
}

/**
 * バリデーションエラー
 */
export class ValidationError extends AppError {
	constructor(message: string) {
		super(`Validation error: ${message}`);
	}
}

/**
 * 権限エラー
 */
export class ForbiddenError extends AppError {
	constructor(message = "Forbidden") {
		super(message);
	}
}
