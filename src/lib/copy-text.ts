/**
 * Copy text to the clipboard and report whether it worked. The clipboard API is
 * refused in a cross-origin iframe (our embeds) and when the browser denies the
 * permission, so fall back to selecting a hidden textarea. Show "Copied" only
 * when this resolves to true.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }
}
