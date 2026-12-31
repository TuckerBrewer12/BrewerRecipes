export const MAX_PHOTOS = 6;

// Vercel rejects request bodies over 4.5 MB, so photos are sent one per request.
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const SCAN_PATH = /^scans\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
