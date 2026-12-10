/** Where each share option sends the link. Plain links: no SDKs, nothing loaded upfront. */
export function shareLinks(url: string, text: string) {
  const both = `${text} ${url}`;
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(both)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    email: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(both)}`,
  };
}

/** Copy to the clipboard, falling back to the old textarea trick where the API is blocked. */
export async function copyText(value: string): Promise<boolean> {
  try {
    // Some browsers leave the promise hanging when the page is not focused: give up after 1s.
    await Promise.race([
      navigator.clipboard.writeText(value),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1000)),
    ]);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}
