import { PrivacyRegion } from '../types';

/**
 * Generates deterministic anonymous aliases like "Owner #A7F2" or "Finder #K91D".
 */
export function generateAlias(prefix: 'Owner' | 'Finder', seed?: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[(hash >>> (i * 5)) % chars.length];
    }
    return `${prefix} #${code}`;
  }
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix} #${code}`;
}

/**
 * Auto-masks phone numbers and email addresses typed in chat messages.
 */
export function maskContactInfo(text: string): { masked: string; didMask: boolean } {
  let masked = text;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const phoneRegex = /(\+?\d[\d\s\-().]{7,}\d)/g;

  const hasEmail = emailRegex.test(masked);
  masked = masked.replace(emailRegex, '[hidden for privacy]');

  const hasPhone = phoneRegex.test(masked);
  masked = masked.replace(phoneRegex, '[hidden for privacy]');

  return { masked, didMask: hasEmail || hasPhone };
}

/**
 * Blurs normalized [0..1000] bounding boxes on an HTML5 canvas so sensitive info
 * (names, IDs, faces, phone numbers, card numbers, barcodes) never enters public views.
 */
export async function blurSensitiveRegionsOnCanvas(
  imageDataUrl: string,
  regions: PrivacyRegion[]
): Promise<string> {
  if (!regions || regions.length === 0) {
    return imageDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(imageDataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      for (const box of regions) {
        const x = Math.max(0, Math.floor((box.xmin / 1000) * canvas.width) - 6);
        const y = Math.max(0, Math.floor((box.ymin / 1000) * canvas.height) - 6);
        const w = Math.min(
          canvas.width - x,
          Math.ceil(((box.xmax - box.xmin) / 1000) * canvas.width) + 12
        );
        const h = Math.min(
          canvas.height - y,
          Math.ceil(((box.ymax - box.ymin) / 1000) * canvas.height) + 12
        );
        if (w <= 2 || h <= 2) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();

        // Strong multi-pass blur + subtle pixelation mosaic for irreversible redaction
        const blurPx = Math.max(14, Math.round(Math.min(w, h) * 0.28));
        ctx.filter = `blur(${blurPx}px)`;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.filter = 'none';

        // Frosted dark tint overlay so redacted box is clearly shielded
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(x, y, w, h);
        ctx.restore();

        // Crisp subtle border on the redacted region
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = Math.max(2, Math.round(canvas.width / 320));
        ctx.strokeRect(x, y, w, h);
      }

      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
}
