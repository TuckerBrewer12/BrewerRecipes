export const MAX_PHOTOS = 6;

/** Vercel refuses requests over 4.5 MB, so photos are sent one per request and stay under this. */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export const PHOTO_EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
