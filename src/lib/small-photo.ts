/** The address of a list-sized copy of a photo. */
export const smallPhotoUrl = (path: string | null) => path && `/api/small-photo?path=${encodeURIComponent(path)}`;
