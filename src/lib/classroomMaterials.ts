import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ClassroomUploadedItem {
  id: string;
  name: string;
  size: string;
  kind: 'image' | 'pdf' | 'text' | 'other';
  url: string;
  isBlobUrl?: boolean;
  dataUrl?: string;
  textContent?: string;
  pdfDoc?: PDFDocumentProxy;
  pdfPageNum?: number;
}

const MAX_SYNC_DATA_URL_LEN = 480000;
const MAX_SYNC_TEXT_LEN = 320000;

export const formatFileSizeLabel = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const classifyUploadedFile = (file: File): ClassroomUploadedItem['kind'] => {
  const nameLower = file.name.toLowerCase();
  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(nameLower)) {
    return 'image';
  }
  if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
    return 'pdf';
  }
  if (file.type.startsWith('text/') || /\.(txt|md|csv)$/.test(nameLower)) {
    return 'text';
  }
  return 'other';
};

function canvasToBoundedJpegDataUrl(canvas: HTMLCanvasElement, maxLen = MAX_SYNC_DATA_URL_LEN): string {
  const qualities = [0.78, 0.62, 0.48, 0.35];
  for (const q of qualities) {
    const url = canvas.toDataURL('image/jpeg', q);
    if (url.length <= maxLen) return url;
  }
  // Downscale once more if image was extremely dense
  const scaled = document.createElement('canvas');
  const ratio = 0.68;
  scaled.width = Math.max(320, Math.round(canvas.width * ratio));
  scaled.height = Math.max(240, Math.round(canvas.height * ratio));
  const ctx = scaled.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, scaled.width, scaled.height);
    ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
    return scaled.toDataURL('image/jpeg', 0.45).slice(0, maxLen);
  }
  return canvas.toDataURL('image/jpeg', 0.35).slice(0, maxLen);
}

async function compressImageFileToDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1360;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 800) * scale));
        const h = Math.max(1, Math.round((img.height || 600) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvasToBoundedJpegDataUrl(canvas));
      } catch {
        resolve(undefined);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(undefined);
    };
    img.src = objUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export async function renderClassroomItemForSync(
  item: ClassroomUploadedItem
): Promise<{ dataUrl?: string; textContent?: string }> {
  if (item.dataUrl) {
    return { dataUrl: item.dataUrl };
  }
  if (item.kind === 'text') {
    return { textContent: (item.textContent || '').slice(0, MAX_SYNC_TEXT_LEN) };
  }
  if (item.pdfDoc && item.pdfPageNum) {
    try {
      const page = await item.pdfDoc.getPage(item.pdfPageNum);
      const unscaled = page.getViewport({ scale: 1 });
      const targetWidth = 1240;
      const scale = Math.min(2, Math.max(0.8, targetWidth / Math.max(unscaled.width, 320)));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return {};
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const dataUrl = canvasToBoundedJpegDataUrl(canvas);
      item.dataUrl = dataUrl;
      item.url = dataUrl;
      return { dataUrl };
    } catch {
      return {};
    }
  }
  if (item.url.startsWith('data:')) {
    return { dataUrl: item.url.slice(0, MAX_SYNC_DATA_URL_LEN) };
  }
  return {};
}

export async function prepareClassroomFiles(files: File[]): Promise<ClassroomUploadedItem[]> {
  const results: ClassroomUploadedItem[] = [];
  const baseStamp = Date.now();

  for (let idx = 0; idx < files.length; idx += 1) {
    const file = files[idx];
    const kind = classifyUploadedFile(file);
    const size = formatFileSizeLabel(file.size);

    if (kind === 'image') {
      const compressed = await compressImageFileToDataUrl(file);
      const blobUrl = compressed ? '' : URL.createObjectURL(file);
      results.push({
        id: `img-${baseStamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size,
        kind: 'image',
        url: compressed || blobUrl,
        isBlobUrl: !compressed,
        dataUrl: compressed,
      });
      continue;
    }

    if (kind === 'text') {
      let textContent = '';
      try {
        textContent = (await file.text()).slice(0, MAX_SYNC_TEXT_LEN);
      } catch {
        textContent = '';
      }
      const blobUrl = URL.createObjectURL(file);
      results.push({
        id: `txt-${baseStamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size,
        kind: 'text',
        url: blobUrl,
        isBlobUrl: true,
        textContent,
      });
      continue;
    }

    if (kind === 'pdf') {
      try {
        const buffer = await file.arrayBuffer();
        const pdfDoc = await pdfjsLib.getDocument({ data: buffer }).promise;
        const pageCount = Math.min(pdfDoc.numPages, 300);
        for (let p = 1; p <= pageCount; p += 1) {
          results.push({
            id: `pdf-${baseStamp}-${idx}-p${p}-${Math.random().toString(36).slice(2, 5)}`,
            name: `${file.name} — Page ${p} of ${pdfDoc.numPages}`,
            size,
            kind: 'image',
            url: '',
            pdfDoc,
            pdfPageNum: p,
          });
        }
        continue;
      } catch {
        // Fall back to direct PDF if pdfjs could not parse (e.g. encrypted PDF)
        const smallDataUrl = file.size <= 350 * 1024 ? await readFileAsDataUrl(file) : undefined;
        const blobUrl = smallDataUrl || URL.createObjectURL(file);
        results.push({
          id: `pdf-${baseStamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          size,
          kind: 'pdf',
          url: blobUrl,
          isBlobUrl: !smallDataUrl,
          dataUrl: smallDataUrl,
        });
        continue;
      }
    }

    const smallDataUrl = file.size <= 350 * 1024 ? await readFileAsDataUrl(file) : undefined;
    const blobUrl = smallDataUrl || URL.createObjectURL(file);
    results.push({
      id: `oth-${baseStamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      size,
      kind: 'other',
      url: blobUrl,
      isBlobUrl: !smallDataUrl,
      dataUrl: smallDataUrl,
    });
  }

  return results;
}
