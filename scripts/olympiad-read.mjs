// Reading the olympiad archive's files: the text of a PDF, a Word file or a slide deck, and whether that text can be read.
// Shared by scripts/olympiad-import.mjs (the import report) and scripts/olympiad-bank.mjs (the problems for the site).
//
// Reading PDFs needs pdfjs-dist, which the site itself does not use: install it without saving
// (npm install --no-save pdfjs-dist@4.10.38), or set PDFJS_DIST to the folder of an installed copy.

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { pathToFileURL } from 'url';

export const loadPdfjs = async () => {
  const base = process.env.PDFJS_DIST;
  const target = base ? pathToFileURL(path.join(base, 'legacy', 'build', 'pdf.mjs')).href : 'pdfjs-dist/legacy/build/pdf.mjs';
  try {
    return await import(target);
  } catch {
    console.error('pdfjs-dist was not found: npm install --no-save pdfjs-dist@4.10.38, or set PDFJS_DIST.');
    process.exit(1);
  }
};

// One file out of a ZIP container (a .docx or .pptx), from its central directory
export const unzipEntries = (buf, test) => {
  const out = [];
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    if (test(name)) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      out.push({ name, data: method === 0 ? data : zlib.inflateRawSync(data) });
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
};

export const xmlText = xml =>
  xml
    .replace(/<w:tab\/>|<a:tab\/>/g, '\t')
    .replace(/<\/w:p>|<\/a:p>|<w:br\/>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

const pdfPages = async (pdfjs, buf) => {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), verbosity: 0 }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    pages.push(tc.items.map(it => it.str + (it.hasEOL ? '\n' : '')).join(''));
  }
  return pages;
};

// Whether a text can be read: Mongolian, English, or garbled. Old Mongolian fonts give Cyrillic as Latin look-alikes
// («OJIHMIIHA» for «ОЛИМПИАД»); such a text layer is no reading of the paper.
const EN_WORDS = new Set(['the', 'and', 'of', 'to', 'in', 'is', 'for', 'with', 'that', 'are', 'what', 'which', 'calculate', 'write']);
export const readable = text => {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length < 200) return 'none';
  const cyrillic = (text.match(/\p{Script=Cyrillic}/gu) ?? []).length;
  if (cyrillic / letters.length > 0.4) return 'mn';
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const english = words.filter(w => EN_WORDS.has(w)).length;
  return words.length && english / words.length > 0.03 ? 'en' : 'garbled';
};

// The text of a file, its pages (a PDF's text page by page) and how many of its pages are scans with no text
export const readText = async (pdfjs, file, ext) => {
  const buf = fs.readFileSync(file);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  if (ext === '.pdf') {
    try {
      const pages = await pdfPages(pdfjs, buf);
      return { hash, text: pages.join('\n'), pageTexts: pages, pages: pages.length, scanPages: pages.filter(t => t.replace(/\s/g, '').length < 80).length };
    } catch (e) {
      return { hash, text: '', pages: 0, scanPages: 0, error: e.message };
    }
  }
  if (ext === '.docx') {
    const [doc] = unzipEntries(buf, n => n === 'word/document.xml');
    return { hash, text: doc ? xmlText(doc.data.toString('utf8')) : '', pages: null, scanPages: 0 };
  }
  if (ext === '.pptx') {
    const slides = unzipEntries(buf, n => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    return { hash, text: slides.map(s => xmlText(s.data.toString('utf8'))).join('\n'), pages: slides.length, scanPages: 0 };
  }
  return { hash, text: '', pages: null, scanPages: 0 };
};
