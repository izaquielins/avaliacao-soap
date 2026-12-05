/* Extrai as linhas de texto de um PDF de laudo, no próprio aparelho.
   SOAPP v1: o pdf.js é servido pelo próprio app (pasta /pdfjs), não por CDN. */
let pdfjs: any;

async function carregar(): Promise<any> {
  if (pdfjs) return pdfjs;
  const base = document.baseURI;
  const url = new URL('pdfjs/pdf.min.mjs', base).href;
  pdfjs = await import(/* @vite-ignore */ url);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.mjs', base).href;
  return pdfjs;
}

export async function linhasDoPdf(file: File): Promise<string[]> {
  const lib = await carregar();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const out: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    const rows: { y: number; a: { x: number; s: string }[] }[] = [];
    tc.items.forEach((it: any) => {
      if (!it.str || !it.str.trim()) return;
      const y = it.transform[5], x = it.transform[4];
      let r = rows.find((q) => Math.abs(q.y - y) <= 3);
      if (!r) { r = { y, a: [] }; rows.push(r); }
      r.a.push({ x, s: it.str });
    });
    rows.sort((a, b) => b.y - a.y).forEach((r) => out.push(r.a.sort((a, b) => a.x - b.x).map((i) => i.s).join(' ').replace(/\s+/g, ' ')));
  }
  return out;
}
