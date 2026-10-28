/**
 * Helpers for generated PDF reports: opening them for viewing (with a
 * download fallback when popups are blocked) and converting to base64 so the
 * server-side email sender can attach them.
 */

/** Opens a PDF blob in a new browser tab; falls back to a download if popups are blocked. */
export function openPdfBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, '_blank');
  if (opened) {
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Reads a Blob as a base64 string (data-URL prefix stripped). */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the generated PDF.'));
    reader.readAsDataURL(blob);
  });
}
