export function hashtag(value: string) {
  const part = value.replace(/[^\p{L}\p{M}\p{N}_]/gu, "").slice(0, 59);
  return part ? "#" + part : "";
}

export async function copyText(text: string, notify: (message: string) => void) {
  try {
    await navigator.clipboard.writeText(text);
    notify("Copied to clipboard");
  } catch {
    notify("Couldn't copy. Select the text and copy it manually.");
  }
}
