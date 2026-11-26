export interface ProcessedImageResult {
  fullBlob: Blob;
  thumbnailBlob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
}

const MAX_FULL_DIMENSION = 1200;
const FULL_JPEG_QUALITY = 0.8;
const MAX_THUMB_DIMENSION = 320;
const THUMB_JPEG_QUALITY = 0.72;
const MAX_INPUT_FILE_MB = 25;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذّرت قراءة ملف الصورة. تأكد من أن الملف صورة صالحة (JPG أو PNG أو WebP).'));
    img.src = src;
  });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('فشل ضغط الصورة داخل المتصفح. جرّب صورة أصغر حجماً.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

async function renderResizedBlobs(img: HTMLImageElement): Promise<ProcessedImageResult> {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  if (!naturalW || !naturalH) {
    throw new Error('الصورة المختارة فارغة أو تالفة. جرّب اختيار صورة أخرى.');
  }

  const fullScale = Math.min(1, MAX_FULL_DIMENSION / Math.max(naturalW, naturalH));
  const fullW = Math.max(1, Math.round(naturalW * fullScale));
  const fullH = Math.max(1, Math.round(naturalH * fullScale));

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = fullW;
  fullCanvas.height = fullH;
  const fullCtx = fullCanvas.getContext('2d');
  if (!fullCtx) {
    throw new Error('المتصفح لا يدعم معالجة الصور عبر Canvas.');
  }
  fullCtx.imageSmoothingEnabled = true;
  fullCtx.imageSmoothingQuality = 'high';
  fullCtx.drawImage(img, 0, 0, fullW, fullH);
  const fullBlob = await canvasToJpegBlob(fullCanvas, FULL_JPEG_QUALITY);

  const thumbScale = Math.min(1, MAX_THUMB_DIMENSION / Math.max(naturalW, naturalH));
  const thumbW = Math.max(1, Math.round(naturalW * thumbScale));
  const thumbH = Math.max(1, Math.round(naturalH * thumbScale));

  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = thumbW;
  thumbCanvas.height = thumbH;
  const thumbCtx = thumbCanvas.getContext('2d');
  if (!thumbCtx) {
    throw new Error('المتصفح لا يدعم إنشاء معاينة مصغرة للصورة.');
  }
  thumbCtx.imageSmoothingEnabled = true;
  thumbCtx.imageSmoothingQuality = 'medium';
  thumbCtx.drawImage(fullCanvas, 0, 0, thumbW, thumbH);
  const thumbnailBlob = await canvasToJpegBlob(thumbCanvas, THUMB_JPEG_QUALITY);

  return {
    fullBlob,
    thumbnailBlob,
    width: fullW,
    height: fullH,
    sizeBytes: fullBlob.size + thumbnailBlob.size,
  };
}

export async function processImageFile(file: File): Promise<ProcessedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`الملف "${file.name}" ليس صورة. اختر ملفاً بصيغة JPG أو PNG أو WebP.`);
  }
  if (file.size > MAX_INPUT_FILE_MB * 1024 * 1024) {
    throw new Error(`حجم الصورة "${file.name}" يتجاوز ${MAX_INPUT_FILE_MB} ميجابايت. اختر صورة أصغر.`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    return await renderResizedBlobs(img);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function urlToCompressedBlobs(url: string): Promise<ProcessedImageResult | null> {
  try {
    const img = await loadImageElement(url);
    return await renderResizedBlobs(img);
  } catch {
    return null;
  }
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذّر تحويل الصورة للنسخ الاحتياطي.'));
      }
    };
    reader.onerror = () => reject(new Error('حدث خطأ أثناء قراءة بيانات الصورة.'));
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  if (parts.length !== 2) {
    throw new Error('صيغة الصورة داخل النسخة الاحتياطية غير صالحة.');
  }
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], {type: mime});
}
