import { dataUrlToBlob } from "./image";

/**
 * Share a message (optionally with an image caption) using the best method the
 * device supports — this is "progressive enhancement":
 *
 *  - Phones with the Web Share API get the native share sheet, which attaches
 *    the image AND pre-fills the caption, then hands off to WhatsApp.
 *  - Everywhere else (most desktops) we fall back to copying the caption to the
 *    clipboard and downloading the image, so nothing is lost.
 */

export type ShareOutcome =
  | "shared" // native share sheet used
  | "share-cancelled" // user dismissed the native sheet
  | "copied" // caption copied (no image)
  | "downloaded" // image downloaded + caption copied (desktop fallback)
  | "downloaded-no-copy" // image downloaded, but clipboard was blocked
  | "failed"; // no image and clipboard blocked — nothing we could do

interface ShareOptions {
  text: string;
  imageUrl?: string;
  fileName?: string;
}

export async function shareMessage({
  text,
  imageUrl,
  fileName = "message-magic.jpg",
}: ShareOptions): Promise<ShareOutcome> {
  const blob = imageUrl ? dataUrlToBlob(imageUrl) : null;
  const file = blob
    ? new File([blob], fileName, { type: blob.type || "image/jpeg" })
    : null;

  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  const canShareThis =
    typeof nav.share === "function" &&
    (!file || (typeof nav.canShare === "function" && nav.canShare({ files: [file] })));

  if (canShareThis) {
    try {
      await nav.share(file ? { text, files: [file] } : { text });
      return "shared";
    } catch (err) {
      // The user closing the share sheet throws AbortError — not a real error.
      if (err instanceof DOMException && err.name === "AbortError") {
        return "share-cancelled";
      }
      // Any other failure falls through to the clipboard/download fallback.
    }
  }

  // Fallback (typically desktop): copy the caption AND download the image.
  // Each is best-effort and independent, so one failing never blocks the other.
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    // Clipboard can be blocked (permissions, no user gesture, insecure context).
  }

  if (imageUrl) {
    downloadDataUrl(imageUrl, fileName);
    return copied ? "downloaded" : "downloaded-no-copy";
  }
  return copied ? "copied" : "failed";
}

function downloadDataUrl(dataUrl: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
