const fs = require('node:fs');
const title = process.argv[2] || 'Modul Pasar Modal (Basic)';
const output = process.argv[3] || 'assets/sertifikat-pasar-modal-basic.pdf';
const description = 'Atas penyelesaian rangkaian aktivitas pembelajaran';
const pdfText = (value) => value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const widths = {
  A: 667,
  B: 667,
  C: 722,
  D: 722,
  E: 667,
  F: 611,
  G: 778,
  H: 722,
  I: 278,
  J: 500,
  K: 667,
  L: 556,
  M: 833,
  N: 722,
  O: 778,
  P: 667,
  Q: 778,
  R: 722,
  S: 667,
  T: 611,
  U: 722,
  V: 667,
  W: 944,
  X: 667,
  Y: 667,
  Z: 611,
  a: 556,
  b: 556,
  c: 500,
  d: 556,
  e: 556,
  f: 278,
  g: 556,
  h: 556,
  i: 222,
  j: 222,
  k: 500,
  l: 222,
  m: 833,
  n: 556,
  o: 556,
  p: 556,
  q: 556,
  r: 333,
  s: 500,
  t: 278,
  u: 556,
  v: 500,
  w: 722,
  x: 500,
  y: 500,
  z: 500,
  ' ': 278,
  '(': 333,
  ')': 333,
  '|': 260,
};
function centered(text, size, y, color = '0.08 0.18 0.29') {
  const width = ([...text].reduce((sum, ch) => sum + (widths[ch] || 556), 0) * size) / 1000;
  return `BT /F1 ${size} Tf ${color} rg ${(842 - width) / 2} ${y} Td (${pdfText(text)}) Tj ET`;
}
const stream = `1 0.993 0.973 rg 0 0 842 595 re f
0.04 0.18 0.30 RG 2 w 28 28 786 539 re S
0.72 0.56 0.27 RG 0.7 w 38 38 766 519 re S
0.04 0.18 0.30 rg 0 545 14 50 re f 0 581 64 14 re f
828 0 14 50 re f 778 0 64 14 re f
0.72 0.56 0.27 RG 2 w 64 518 m 64 531 l 88 531 l S
778 77 m 778 64 l 754 64 l S
${centered('SERTIFIKAT', 42, 462)}
${centered('PENYELESAIAN PEMBELAJARAN', 13, 431, '0.47 0.36 0.16')}
0.72 0.56 0.27 RG 1 w 338 407 m 504 407 l S
${centered('Diberikan kepada', 15, 369)}
${centered('User', 40, 308)}
0.72 0.56 0.27 RG 0.6 w 271 290 m 571 290 l S
${centered(description, 15, 253)}
${centered(title, 24, 210)}
${centered('Telah menyelesaikan seluruh kegiatan pembelajaran pada modul ini.', 13, 173)}
${centered('EDUKASI KEUANGAN  |  PEMBELAJARAN DARING', 10, 91, '0.47 0.36 0.16')}`;
const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
];
let pdf = '%PDF-1.4\n',
  offsets = [0];
objects.forEach((o, i) => {
  offsets.push(Buffer.byteLength(pdf));
  pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
});
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 6\n0000000000 65535 f \n${offsets
  .slice(1)
  .map((n) => String(n).padStart(10, '0') + ' 00000 n \n')
  .join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
fs.writeFileSync(output, pdf);
