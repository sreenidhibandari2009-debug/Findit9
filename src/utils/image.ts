const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB input max before compression

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Please upload a JPEG, PNG, or WebP image.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'Image exceeds the 10 MB limit. Please choose a smaller photo.';
  }
  return null;
}

/**
 * Compresses and resizes an uploaded File (or image URL) to <= 1024px wide JPEG
 * so Gemini API calls are fast and localStorage stays compact.
 */
export async function compressImageFile(
  file: File,
  maxDim = 1024,
  quality = 0.82
): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Converts a local asset URL (like /src/assets/images/...) into compressed base64
 * for multimodal Gemini comparisons when needed.
 */
export async function imageUrlToBase64(
  url: string,
  maxDim = 768
): Promise<{ base64: string; mimeType: 'image/jpeg' } | null> {
  if (url.startsWith('data:image/')) {
    const parts = url.split(',');
    const mimeMatch = parts[0].match(/data:(image\/[a-zA-Z+]+);base64/);
    return {
      base64: parts[1] || '',
      mimeType: (mimeMatch?.[1] as 'image/jpeg') || 'image/jpeg',
    };
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const file = new File([blob], 'item.jpg', { type: blob.type || 'image/jpeg' });
    const compressed = await compressImageFile(file, maxDim, 0.8);
    return { base64: compressed.base64, mimeType: compressed.mimeType };
  } catch {
    return null;
  }
}
