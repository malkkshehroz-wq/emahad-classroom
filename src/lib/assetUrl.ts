export function resolveAssetUrl(rawUrl?: string | null): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';
  if (/^(https?:|data:|blob:|mailto:|tel:|#)/i.test(url)) {
    return url;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (url.startsWith('/')) {
    if (normalizedBase !== '/' && url.startsWith(normalizedBase)) {
      return url;
    }
    return `${normalizedBase}${url.slice(1)}`;
  }
  return `${normalizedBase}${url.replace(/^\.\//, '')}`;
}

export function compressImageFileForCloud(
  file: File,
  maxDataUrlChars = 680_000,
  maxWidth = 1600
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data'));
        return;
      }
      if (rawDataUrl.length <= maxDataUrlChars) {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not optimize image for cloud sync'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const qualities = [0.85, 0.72, 0.58, 0.45];
        for (const q of qualities) {
          const jpeg = canvas.toDataURL('image/jpeg', q);
          if (jpeg.length <= maxDataUrlChars) {
            resolve(jpeg);
            return;
          }
        }
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = Math.max(1, Math.round(targetW * 0.65));
        smallCanvas.height = Math.max(1, Math.round(targetH * 0.65));
        const sctx = smallCanvas.getContext('2d');
        if (sctx) {
          sctx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
          const smallJpeg = smallCanvas.toDataURL('image/jpeg', 0.6);
          if (smallJpeg.length <= maxDataUrlChars) {
            resolve(smallJpeg);
            return;
          }
        }
        reject(new Error('Image is still too large after compression. Please pick a smaller file.'));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
