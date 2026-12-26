/** Gera um .xlsx de verdade no aparelho, sem biblioteca: um zip sem compressão com os XMLs do formato. */
export type Tone = 'normal' | 'done' | 'late' | 'soon';
export type XCell = { v: string | number; as?: 'title' | 'text' | 'center' | 'date' | 'due' | 'time' | 'link' | 'number' | 'big' | 'huge' | 'small'; tone?: Tone } | null;
export interface XSheet { name: string; widths: number[]; head?: string[]; headAt?: number; rows: XCell[][]; tab: string; filter?: boolean; heights?: Record<number, number> }

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const serial = (iso: string) => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5);
export const clock = (hhmm: string) => (+hhmm.slice(0, 2) * 60 + +hhmm.slice(3, 5)) / 1440;
const letter = (i: number): string => (i > 25 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));

export function xlsx(sheets: XSheet[]): Uint8Array<ArrayBuffer> {
  const fonts: string[] = [], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], xfs: string[] = [], put = (l: string[], x: string) => { const i = l.indexOf(x); return i < 0 ? l.push(x) - 1 : i; };
  const font = (size: number, color: string, bold = false, strike = false) => put(fonts, `<font>${bold ? '<b/>' : ''}${strike ? '<strike/>' : ''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Arial"/></font>`);
  const fill = (c?: string) => (c ? put(fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`) : 0);
  const xf = (f: number, bg: number, line: number, h: string, num = 0, wrap = false) => put(xfs, `<xf numFmtId="${num}" fontId="${f}" fillId="${bg}" borderId="${line}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="center"${wrap ? ' wrapText="1"' : ''}/></xf>`);
  xf(font(12, '1A0F0A'), 0, 0, 'left');
  const BG = { normal: undefined, done: 'F1F1F0', late: 'FAD2CF', soon: 'FFE9C7' };
  const style = (c: NonNullable<XCell>) => {
    const t = c.tone ?? 'normal', done = t === 'done', ink = done ? 'A29A95' : '1A0F0A', bg = fill(BG[t]), as = c.as ?? 'text';
    if (as === 'huge') return xf(font(20, '1A0F0A', true), 0, 0, 'left'); if (as === 'big') return xf(font(28, c.tone === 'late' ? 'E8571C' : '1A0F0A', true), 0, 0, 'left'); if (as === 'small') return xf(font(10, '6F5D53'), 0, 0, 'left');
    if (as === 'link') return xf(font(10, done ? ink : '1155CC', false, done), bg, 1, 'left'); if (as === 'title') return xf(font(12, ink, true, done), bg, 1, 'left', 0, true);
    return xf(font(12, as === 'due' && !done ? 'E8571C' : ink, as === 'due', done), bg, 1, as === 'text' ? 'left' : 'center', as === 'date' || as === 'due' ? 165 : as === 'time' ? 166 : as === 'number' ? 4 : 0, as === 'text');
  };
  const cell = (c: XCell, r: number, i: number, s: number) => (!c || c.v === '' ? `<c r="${letter(i)}${r}" s="${s}"/>` : typeof c.v === 'number' ? `<c r="${letter(i)}${r}" s="${s}"><v>${c.v}</v></c>` : `<c r="${letter(i)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(c.v)}</t></is></c>`);
  const pages = sheets.map(sh => {
    const at = sh.headAt ?? 1, body: string[] = [], all = [...sh.rows]; let r = 0;
    const line = (cells: XCell[], s: (c: XCell) => number, h: number) => { r++; body.push(`<row r="${r}" ht="${sh.heights?.[r] ?? h}" customHeight="1">${cells.map((c, i) => cell(c, r, i, s(c))).join('')}</row>`); };
    const plain = (c: XCell) => (c ? style(c) : 0);
    while (r < at - 1) line(all.shift() ?? [], plain, 18);
    if (sh.head) line(sh.head.map(v => ({ v })), () => xf(font(12, 'FFFFFF', true), fill('1A0F0A'), 0, 'left', 0, true), 34);
    for (const x of all) line(x, c => (c ? style(c) : xf(font(12, '1A0F0A'), 0, 1, 'left')), 40);
    const last = `${letter(sh.widths.length - 1)}${Math.max(r, at)}`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><tabColor rgb="FF${sh.tab}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0">${sh.head ? `<pane xSplit="1" ySplit="${at}" topLeftCell="B${at + 1}" activePane="bottomRight" state="frozen"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body.join('')}</sheetData>${sh.filter ? `<autoFilter ref="A${at}:${last}"/>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
  });
  const names = sheets.map((s, i) => { const base = (s.name.replace(/[[\]:*?/\\]/g, ' ').trim() || 'Planilha').slice(0, 28); return sheets.findIndex(o => o.name === s.name) === i ? base : `${base} ${i + 1}`; });
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${pages.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${P}">${pages.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${pages.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet xmlns="${M}"><numFmts count="2"><numFmt numFmtId="165" formatCode="ddd dd/mm"/><numFmt numFmtId="166" formatCode="hh:mm"/></numFmts><fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFE8DDD5"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...pages.map((p, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, p]),
  ]);
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], central: Uint8Array[] = []; let at = 0;
  const head = (sig: number, extra: number[], tail: number[]) => { const v = new DataView(new ArrayBuffer(4 + extra.length * 2 + 12 + tail.length * 2)); let o = 0; v.setUint32(o, sig, true); o += 4; for (const x of extra) { v.setUint16(o, x, true); o += 2; } return { v, o, tail }; };
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text), c = crc(d);
    const make = (sig: number, extra: number[], tail: number[]) => { const { v, o } = head(sig, extra, tail); v.setUint32(o, c, true); v.setUint32(o + 4, d.length, true); v.setUint32(o + 8, d.length, true); tail.forEach((x, i) => v.setUint16(o + 12 + i * 2, x, true)); return new Uint8Array(v.buffer); };
    const local = make(0x04034b50, [20, 0x0800, 0, 0, 0x21], [n.length, 0]);
    central.push(make(0x02014b50, [20, 20, 0x0800, 0, 0, 0x21], [n.length, 0, 0, 0, 0, 0, 0, at & 0xffff, at >>> 16]), n); parts.push(local, n, d); at += local.length + n.length + d.length;
  }
  const size = central.reduce((s, x) => s + x.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of all) { out.set(x, o); o += x.length; } return out;
}
