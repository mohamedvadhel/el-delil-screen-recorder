// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { parseLesson } from '../../src/core';
import { inkToJSON, type InkJSON } from '../../src/ink/model';
import { studentHtml } from '../../src/render/student';
import { lessonRow } from '../../src/storage/backup';
import { BUNDLE_INK, BUNDLE_LESSON, fileBase, makeBundle, readBundle } from '../../src/storage/bundle';
import { crc32, readZip, writeZip, type ZipEntry } from '../../src/storage/zip';

const enc = new TextEncoder();
const dec = new TextDecoder();
const suites = readFileSync('lessons/suites-rattrapage-2026-ex1.tableau.md', 'utf8');

/** Archive dont les entrées sont compressées (comme celles du Finder ou de l'Explorateur). */
function deflatedZip(entries: ZipEntry[]): Uint8Array {
  const z = writeZip(entries);
  const out: Uint8Array[] = [];
  const v = new DataView(z.buffer);
  // reconstruit l'archive avec la méthode 8
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  let p = 0;
  for (const e of entries) {
    const comp = deflateRawSync(e.data);
    const nlen = v.getUint16(p + 26, true);
    const local = z.slice(p, p + 30 + nlen);
    const lv = new DataView(local.buffer);
    lv.setUint16(8, 8, true);
    lv.setUint32(18, comp.length, true);
    locals.push(local, comp);
    const c = new Uint8Array(46 + nlen);
    const cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, 8, true);
    cv.setUint32(16, crc32(e.data), true);
    cv.setUint32(20, comp.length, true);
    cv.setUint32(24, e.data.length, true);
    cv.setUint16(28, nlen, true);
    cv.setUint32(42, offset, true);
    c.set(local.subarray(30), 46);
    centrals.push(c);
    offset += local.length + comp.length;
    p += 30 + nlen + e.data.length;
  }
  const cd = centrals.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cd, true);
  ev.setUint32(16, offset, true);
  out.push(...locals, ...centrals, end);
  const all = new Uint8Array(out.reduce((n, x) => n + x.length, 0));
  let k = 0;
  for (const x of out) {
    all.set(x, k);
    k += x.length;
  }
  return all;
}

describe('archives .zip', () => {
  it('calcule le CRC-32 standard', () => {
    expect(crc32(enc.encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it('écrit puis relit des entrées (noms accentués compris)', async () => {
    const entries = [
      { name: 'cours.tableau.md', data: enc.encode('# Équations\n') },
      { name: 'dossier/é.txt', data: enc.encode('é'.repeat(1000)) },
      { name: 'vide.json', data: new Uint8Array() }
    ];
    const back = await readZip(writeZip(entries));
    expect(back.map((e) => e.name)).toEqual(entries.map((e) => e.name));
    expect(back.map((e) => dec.decode(e.data))).toEqual(entries.map((e) => dec.decode(e.data)));
  });

  it('lit les entrées compressées (deflate)', async () => {
    const text = 'Suites numériques '.repeat(500);
    const back = await readZip(deflatedZip([{ name: 'a.md', data: enc.encode(text) }]));
    expect(dec.decode(back[0]?.data)).toBe(text);
  });

  it('refuse un fichier qui n’est pas une archive ou une archive abîmée', async () => {
    await expect(readZip(enc.encode('pas une archive'))).rejects.toThrow(/n’est pas une archive/);
    const z = writeZip([{ name: 'a.md', data: enc.encode('bonjour') }]);
    z[34] = (z[34] ?? 0) ^ 0xff; // contenu modifié : CRC faux
    await expect(readZip(z)).rejects.toThrow(/abîmée/);
  });

  it('refuse une entrée dont la taille décompressée dépasse l’annonce', async () => {
    const z = deflatedZip([{ name: 'a.md', data: enc.encode('x'.repeat(5000)) }]);
    // annonce 10 octets au lieu de 5000 dans le répertoire central
    const v = new DataView(z.buffer);
    let p = z.length - 22;
    p = v.getUint32(p + 16, true);
    v.setUint32(p + 24, 10, true);
    await expect(readZip(z)).rejects.toThrow(/abîmée/);
  });
});

describe('fichier .tableau.zip', () => {
  const row = lessonRow(suites, 1);
  const ink: InkJSON = {
    v: 1,
    anchors: { 'etape-1.1': [{ t: 'pen', c: 'c1', w: 60, p: [100, 200, 50, 300, 400, 60] }] },
    sheets: { 'etape-1.1': { open: true, height: 300, text: 'brouillon' } },
    pages: 2
  };

  it('garde le texte, l’identifiant, les annotations et les brouillons', async () => {
    const b = await readBundle(makeBundle(row, ink));
    expect(b.lesson.source).toBe(suites);
    expect(b.lesson.id).toBe(row.id);
    expect(b.lesson.title).toBe(row.title);
    expect(b.ink && inkToJSON(b.ink)).toEqual(ink);
  });

  it('n’ajoute pas d’annotations vides', async () => {
    const z = makeBundle(row, { v: 1, anchors: {}, sheets: {}, pages: 1 });
    const names = (await readZip(z)).map((e) => e.name);
    expect(names).toContain(BUNDLE_LESSON);
    expect(names).not.toContain(BUNDLE_INK);
    expect((await readBundle(z)).ink).toBeNull();
  });

  it('accepte une archive refaite à la main (cours seul, dans un dossier)', async () => {
    const z = deflatedZip([{ name: 'export/mon-cours.tableau.md', data: enc.encode('# Limites\n') }]);
    const b = await readBundle(z, 'mon-cours');
    expect(b.lesson.title).toBe('Limites');
    expect(b.ink).toBeNull();
  });

  it('ignore des annotations abîmées et refuse une archive sans cours', async () => {
    const z = writeZip([
      { name: BUNDLE_LESSON, data: enc.encode('# A\n') },
      { name: BUNDLE_INK, data: enc.encode('{pas du json') }
    ]);
    expect((await readBundle(z)).ink).toBeNull();
    await expect(readBundle(writeZip([{ name: 'image.png', data: new Uint8Array(3) }]))).rejects.toThrow(
      /pas de cours/
    );
  });

  it('produit des noms de fichier sûrs', () => {
    expect(fileBase('Rattrapage 2026 — Exercice 1 : suites')).toBe('rattrapage-2026-exercice-1-suites');
    expect(fileBase('///')).toBe('cours');
  });
});

describe('correction élève', () => {
  const L = parseLesson(suites);
  const html = studentHtml(L, 'Rattrapage 2026', '.card{color:red}', new Date(2026, 0, 2));
  const doc = new DOMParser().parseFromString(html, 'text/html');

  it('est un document complet, autonome et sans script', () => {
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(doc.documentElement.lang).toBe('fr');
    expect(doc.title).toBe('Rattrapage 2026');
    expect(doc.querySelector('style')?.textContent).toContain('.card{color:red}');
    expect(doc.querySelectorAll('script, link, img, iframe')).toHaveLength(0);
    expect(html).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });

  it('replie les étapes de solution et laisse les questions visibles', () => {
    const solutions = L.steps.filter((s) => s.kind === 'etape' || s.kind === 'conclusion');
    expect(doc.querySelectorAll('details.st-step')).toHaveLength(solutions.length);
    expect(doc.querySelectorAll('details[open]')).toHaveLength(0);
    const questions = doc.querySelectorAll('main > .card.k-question');
    expect(questions.length).toBe(L.steps.filter((s) => s.kind === 'question').length);
    expect(doc.querySelector('.enonce')).not.toBeNull();
  });

  it('n’inclut ni les notes du professeur ni le HTML de KaTeX', () => {
    expect(html).not.toContain('entourer les trois données');
    expect(html).not.toContain('prof:');
    expect(doc.querySelectorAll('.katex-html, .pz')).toHaveLength(0);
    expect(doc.querySelectorAll('math').length).toBeGreaterThan(10);
  });

  it('échappe le titre', () => {
    const h = studentHtml(parseLesson('# A'), '<script>alert(1)</script>', '');
    expect(h).not.toContain('<script>');
  });
});

describe('alphabets mathématiques', () => {
  it('remplace les variantes que MathML Core ignore', async () => {
    const { mathVariant } = await import('../../src/render/student');
    expect(mathVariant('RNZ', 'double-struck')).toBe('ℝℕℤ');
    expect(mathVariant('C', 'script')).toBe('𝒞');
    expect(mathVariant('u1', 'bold')).toBe('𝐮𝟏');
    expect(mathVariant('x', 'normal')).toBe('x');
  });

  it('les applique dans la correction élève', () => {
    const html = studentHtml(parseLesson('::: etape 1 A\nSur $\\R$ et $\\mathcal{C}_f$.\n:::\n'), 'T', '');
    expect(html).toContain('ℝ');
    expect(html).toContain('𝒞');
    expect(html).not.toMatch(/mathvariant="(double-struck|script)"/);
  });
});
