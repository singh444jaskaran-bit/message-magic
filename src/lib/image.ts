/**
 * Image helpers. The key job is keeping images SMALL: a raw phone photo is
 * several megabytes, and localStorage only holds ~5MB total. We resize with a
 * canvas and re-encode as JPEG, which brings a photo down to ~100-300KB.
 */

/**
 * Load an image File, scale it so its longest side is at most `maxDimension`
 * pixels, and return a compressed JPEG data URL.
 */
export async function fileToResizedDataUrl(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<string> {
  const image = await loadImage(file);
  const { width, height } = scaleToFit(
    image.naturalWidth,
    image.naturalHeight,
    maxDimension
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process the image (no canvas context).");
  ctx.drawImage(image, 0, 0, width, height);

  // JPEG keeps photos tiny. (PNG would preserve transparency but be far larger.)
  return canvas.toDataURL("image/jpeg", quality);
}

function scaleToFit(
  width: number,
  height: number,
  max: number
): { width: number; height: number } {
  if (width <= max && height <= max) return { width, height };
  const ratio = Math.min(max / width, max / height);
  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    // An object URL is a short-lived local reference to the file. We revoke it
    // once the image has loaded so we don't leak memory.
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("That file doesn't look like a readable image."));
    };
    image.src = objectUrl;
  });
}

/** Convert a data: URL into a Blob — needed for downloads and the Web Share API. */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}
