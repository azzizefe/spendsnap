import type { ImagePickerAsset } from 'expo-image-picker';

/**
 * expo-file-system is not available on web, so the receipt is kept as a
 * data URI inside storage. The picker is called with `base64: true` on web.
 */
export async function saveReceipt(asset: ImagePickerAsset): Promise<string> {
  if (asset.base64) {
    return `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`;
  }
  return asset.uri;
}

export function deleteReceipt(_uri: string | undefined): void {
  // Nothing to clean up: the data URI is removed together with the expense.
}
