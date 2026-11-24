const MAX_CHARS = 60_000;
const MAX_PAGES = 6;

type TextItem = { str: string; transform: number[]; width: number; hasEOL: boolean };

// Rebuilds lines from text positions. Text pushed far right on the same line (dates,
// locations) is set apart with " | " so it doesn't run into the title before it.
function pageLines(items: TextItem[]): string[] {
  const lines: string[] = [];
  let line = "";
  let lastEnd = 0;
  let lastY = 0;
  let space = false;

  const close = () => {
    if (line.trim()) lines.push(line.trim());
    line = "";
    space = false;
  };

  for (const item of items) {
    const [a = 0, b = 0, , , x = 0, y = 0] = item.transform;
    const size = Math.hypot(a, b) || 10;
    if (item.str.trim() === "") {
      space ||= item.str.length > 0;
    } else {
      if (line && Math.abs(y - lastY) > size * 0.5) close();
      if (line) {
        const gap = x - lastEnd;
        if (gap > size * 2.5) line += " | ";
        else if (space || gap > size * 0.15) line += " ";
      }
      line += item.str;
      lastEnd = x + item.width;
      lastY = y;
      space = false;
    }
    if (item.hasEOL) close();
  }
  close();
  return lines;
}

export async function readPdfText(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const pages = Math.min(pdf.numPages, MAX_PAGES);
  const lines: string[] = [];
  const links = new Set<string>();
  let size = 0;
  for (let p = 1; p <= pages && size < MAX_CHARS; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    for (const line of pageLines(content.items.flatMap((i) => ("str" in i ? [i] : [])))) {
      lines.push(line);
      size += line.length + 1;
    }
    // Links are often hidden behind words like "LinkedIn"; keep their addresses.
    for (const note of (await page.getAnnotations()) as { url?: string }[]) {
      if (note.url) links.add(note.url);
    }
  }
  if (lines.length > 0) return [...lines, ...links].join("\n");
  const { text } = await extractText(new Uint8Array(bytes), { mergePages: true });
  return text;
}
