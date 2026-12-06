const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const DATA_IMG_RE =
  /<img[^>]+src=["'](data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([^"']+))["']/i;

function decodeDataUrlToFile(mimeRaw: string, base64: string): File | null {
  const mime = mimeRaw.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeRaw.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) return null;
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const ext = mime.split('/')[1] === 'jpeg' ? 'jpg' : mime.split('/')[1];
    return new File([bytes], `pasted-image.${ext}`, { type: mime });
  } catch {
    return null;
  }
}

/**
 * Extract an image File from a clipboard or drag-and-drop DataTransfer.
 * Checks direct file items first, then falls back to `data:image/...;base64`
 * `<img>` tags embedded in `text/html` clipboard payloads.
 */
export function extractPastedImageFile(dataTransfer: DataTransfer | null): File | null {
  if (!dataTransfer) return null;

  if (dataTransfer.files && dataTransfer.files.length > 0) {
    for (const file of Array.from(dataTransfer.files)) {
      if (file.type.startsWith('image/')) return file;
    }
  }

  if (dataTransfer.items && dataTransfer.items.length > 0) {
    for (const item of Array.from(dataTransfer.items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) return file;
      }
    }
  }

  const html = typeof dataTransfer.getData === 'function' ? dataTransfer.getData('text/html') : '';
  if (html) {
    const match = html.match(DATA_IMG_RE);
    if (match && match[2] && match[3]) {
      return decodeDataUrlToFile(match[2], match[3]);
    }
  }

  return null;
}

export async function uploadNoteImage(
  file: File
): Promise<{ ok: true; url: string } | { ok: false; code: string }> {
  const mime = file.type.toLowerCase() === 'image/jpg' ? 'image/jpeg' : file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return { ok: false, code: 'editor.imageUnsupported' };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return { ok: false, code: 'editor.imageTooLarge' };
  }

  const body = new FormData();
  body.set('file', file);

  try {
    const res = await fetch('/api/uploads/image', {
      method: 'POST',
      body,
    });
    const data = (await res.json().catch(() => null)) as { url?: string; code?: string } | null;
    if (!res.ok || !data?.url) {
      return { ok: false, code: data?.code ?? 'editor.imageUploadFailed' };
    }
    return { ok: true, url: data.url };
  } catch {
    return { ok: false, code: 'editor.imageUploadFailed' };
  }
}
