import { File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';

/**
 * Copies a picked photo into the app's document directory so it survives
 * cache clean-ups, and returns the new file URI.
 */
export async function saveReceipt(asset: ImagePickerAsset): Promise<string> {
  const source = new File(asset.uri);
  const extension = source.extension || '.jpg';
  const target = new File(Paths.document, `receipt-${Date.now()}${extension}`);
  await source.copy(target);
  return target.uri;
}

/**
 * Deletes a receipt the app saved itself; ignores files that are already gone.
 * Files outside the document directory (e.g. bundled sample receipts) are left alone.
 */
export function deleteReceipt(uri: string | undefined): void {
  if (!uri || !uri.startsWith(Paths.document.uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // A missing receipt should never block deleting the expense.
  }
}
