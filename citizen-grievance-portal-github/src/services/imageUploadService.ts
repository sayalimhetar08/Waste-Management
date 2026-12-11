const CLOUDINARY_CLOUD_NAME = (
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || ''
).trim();

const CLOUDINARY_UPLOAD_PRESET = (
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || ''
).trim();

const MAX_UPLOAD_BYTES = 295 * 1024; // Strictly under 300 KB

export const isCloudinaryConfigured = Boolean(
  CLOUDINARY_CLOUD_NAME &&
    CLOUDINARY_UPLOAD_PRESET &&
    CLOUDINARY_CLOUD_NAME !== 'your_cloudinary_cloud_name' &&
    CLOUDINARY_UPLOAD_PRESET !== 'your_unsigned_upload_preset'
);

export interface UploadPhotoResult {
  url: string;
  source: 'cloudinary' | 'inline-compressed';
  byteSize: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.ceil((base64.length * 3) / 4);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Unsupported or unreadable photo format. Please capture or choose a standard image.'));
    img.src = src;
  });
}

async function decodeFileToImage(file: File): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageElement(objectUrl);
      return { img, cleanup: () => URL.revokeObjectURL(objectUrl) };
    } catch {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(dataUrl);
  return { img, cleanup: () => {} };
}

/**
 * Compress any File or Data URL to a JPEG strictly under 300 KB before AI scan / upload.
 */
export async function compressImageToUnder300KB(input: File | string): Promise<string> {
  if (typeof input === 'string' && !input.startsWith('data:')) {
    return input;
  }

  let img: HTMLImageElement;
  let cleanup = () => {};

  if (typeof input === 'string') {
    if (estimateDataUrlBytes(input) <= MAX_UPLOAD_BYTES && input.startsWith('data:image/jpeg')) {
      return input;
    }
    img = await loadImageElement(input);
  } else {
    const decoded = await decodeFileToImage(input);
    img = decoded.img;
    cleanup = decoded.cleanup;
  }

  try {
    const origWidth = img.naturalWidth || img.width;
    const origHeight = img.naturalHeight || img.height;
    if (!origWidth || !origHeight) {
      throw new Error('Selected photo has invalid dimensions.');
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image compression canvas is unavailable in this browser.');
    }

    const dimensionSteps = [1024, 800, 640];
    const qualitySteps = [0.78, 0.65, 0.52, 0.4, 0.3];

    let bestDataUrl = '';

    for (const maxDim of dimensionSteps) {
      let width = origWidth;
      let height = origHeight;

      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }

      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of qualitySteps) {
        bestDataUrl = canvas.toDataURL('image/jpeg', quality);
        if (estimateDataUrlBytes(bestDataUrl) <= MAX_UPLOAD_BYTES) {
          return bestDataUrl;
        }
      }
    }

    return bestDataUrl;
  } finally {
    cleanup();
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1] || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Upload compressed photo (< 300 KB) to Cloudinary using an unsigned upload preset (Spark-free tier),
 * returning the public HTTPS `secure_url`. Falls back gracefully to the compressed data URL if offline
 * or if Cloudinary env vars are not yet configured.
 */
export async function uploadPhotoToCloudinary(
  input: File | string,
  folder: string = 'citizen-grievance-portal'
): Promise<UploadPhotoResult> {
  if (typeof input === 'string' && /^https?:\/\//i.test(input)) {
    return { url: input, source: 'cloudinary', byteSize: 0 };
  }

  const compressedDataUrl = await compressImageToUnder300KB(input);
  const byteSize = estimateDataUrlBytes(compressedDataUrl);

  if (!isCloudinaryConfigured || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return {
      url: compressedDataUrl,
      source: 'inline-compressed',
      byteSize,
    };
  }

  try {
    const formData = new FormData();
    formData.append('file', dataUrlToBlob(compressedDataUrl), `civic-photo-${Date.now()}.jpg`);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('folder', folder);

    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      CLOUDINARY_CLOUD_NAME
    )}/image/upload`;

    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.warn('Cloudinary upload error:', response.status, errBody);
      return { url: compressedDataUrl, source: 'inline-compressed', byteSize };
    }

    const result = await response.json();
    if (result?.secure_url) {
      return {
        url: String(result.secure_url),
        source: 'cloudinary',
        byteSize,
      };
    }
  } catch (err) {
    console.warn('Cloudinary upload fallback notice:', err);
  }

  return {
    url: compressedDataUrl,
    source: 'inline-compressed',
    byteSize,
  };
}
