export interface SharePayload {
  title?: string;
  text?: string;
  url?: string;
}

export async function shareContent(
  payload: SharePayload,
): Promise<{ method: 'web-share' | 'clipboard'; copied: boolean }> {
  const fallbackText = [payload.title, payload.text, payload.url]
    .filter(Boolean)
    .join('\n');

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(payload);
      return { method: 'web-share', copied: false };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return { method: 'web-share', copied: false };
      }
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    await navigator.clipboard.writeText(payload.url || fallbackText);
    return { method: 'clipboard', copied: true };
  }

  return { method: 'clipboard', copied: false };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
