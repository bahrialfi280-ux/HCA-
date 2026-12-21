import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { KOP, type SuratItem, formatDateSlash, getAsal } from '../types';
import { triggerBlobDownload } from './storage';

const SURAT_COLUMNS: Array<[string, (x: SuratItem, i: number) => string]> = [
  ['No.', (_, i) => `${i + 1}.`],
  ['Tanggal Surat Masuk', (x) => formatDateSlash(x.tgl)],
  ['Nomor', (x) => x.nomor || ''],
  ['Asal', (x) => getAsal(x)],
  ['Perihal', (x) => x.perihal || ''],
  ['Lampiran', (x) => x.lamp || '-'],
  ['Keterangan', (x) => x.ket || 'Diterima'],
  ['Penerima', (x) => x.penerima || '-'],
];

export { SURAT_COLUMNS };

function escXml(text: string): string {
  return String(text).replace(/[&<>"]/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return ch;
    }
  });
}

export function downloadSuratExcel(items: SuratItem[]): void {
  const ordered = items.slice().reverse();
  const headers = [...SURAT_COLUMNS.map((c) => c[0]), 'Lokasi Hard File'];
  const rows = ordered.map((item, idx) => [
    idx + 1,
    ...SURAT_COLUMNS.slice(1).map((c) => c[1](item, idx)),
    item.lokasi || '',
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [5, 18, 26, 16, 36, 12, 14, 18, 20].map((wch) => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Surat Masuk');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload('Rekap-Surat-Masuk-HIMMAPIS.xlsx', blob);
}

export async function downloadSuratWord(items: SuratItem[]): Promise<void> {
  const ordered = items.slice().reverse();

  const run = (text: string, opts: { b?: boolean; i?: boolean; sz?: number } = {}) => {
    const clean = String(text).replace(/[\x00-\x08\x0B-\x1F]/g, '');
    return `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${
      opts.b ? '<w:b/>' : ''
    }${opts.i ? '<w:i/>' : ''}<w:sz w:val="${opts.sz || 24}"/></w:rPr><w:t xml:space="preserve">${escXml(
      clean
    )}</w:t></w:r>`;
  };

  const par = (
    text: string,
    opts: { b?: boolean; i?: boolean; sz?: number; line?: boolean; after?: number } = {}
  ) =>
    `<w:p><w:pPr>${
      opts.line
        ? '<w:pBdr><w:bottom w:val="double" w:sz="12" w:space="4" w:color="555555"/></w:pBdr>'
        : ''
    }<w:spacing w:after="${opts.after || 0}"/><w:jc w:val="center"/></w:pPr>${run(text, opts)}</w:p>`;

  const colWidths = [6, 11, 20, 12, 16, 10, 12, 13].map((x) => Math.round(x * 155));

  const rowXml = (cells: string[], isHead = false) =>
    `<w:tr>${isHead ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cells
      .map(
        (t, i) =>
          `<w:tc><w:tcPr><w:tcW w:w="${colWidths[i]}" w:type="dxa"/>${
            isHead ? '<w:shd w:val="clear" w:color="auto" w:fill="FF0000"/>' : ''
          }<w:vAlign w:val="center"/></w:tcPr>${par(t, { b: isHead })}</w:tc>`
      )
      .join('')}</w:tr>`;

  const sides = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
    .map((n) => `<w:${n} w:val="single" w:sz="6" w:color="000000"/>`)
    .join('');

  const body =
    par(KOP.jabatan, { b: true, sz: 28 }) +
    par(KOP.periode, { b: true, sz: 28 }) +
    par(KOP.alamat, { i: true, sz: 22 }) +
    par(KOP.kontak, { i: true, sz: 22, line: true, after: 160 }) +
    par(KOP.judul, { b: true, sz: 28 }) +
    par(KOP.kode, { b: true, sz: 28, after: 160 }) +
    `<w:tbl><w:tblPr><w:tblW w:w="15500" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${sides}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${colWidths
      .map((w) => `<w:gridCol w:w="${w}"/>`)
      .join('')}</w:tblGrid>${rowXml(
      SURAT_COLUMNS.map((c) => c[0]),
      true
    )}${ordered.map((x, i) => rowXml(SURAT_COLUMNS.map((c) => c[1](x, i)))).join('')}</w:tbl><w:p/>`;

  const xmlHeader = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `${xmlHeader}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`
  );
  zip.file(
    '_rels/.rels',
    `${xmlHeader}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`
  );
  zip.file(
    'word/document.xml',
    `${xmlHeader}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="669" w:right="669" w:bottom="669" w:left="669" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload('Rekap-Surat-Masuk-HIMMAPIS.docx', blob);
}
