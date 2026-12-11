import { parseInline, plainText, type Lesson } from '../core';
import { renderEnonce, renderInline, renderStep } from './dom';

/**
 * Correction élève autonome : un seul fichier .html, lisible hors ligne sur n'importe quel appareil,
 * sans script. Les questions et rappels sont visibles ; chaque étape de solution est repliée
 * (élément <details>) pour que l'élève cherche d'abord seul. Les notes du professeur, les pages
 * blanches et les annotations ne sont jamais incluses.
 *
 * Les formules sont gardées en MathML seulement (rendu natif des navigateurs) : ni police ni
 * feuille de style KaTeX à embarquer, le fichier reste léger.
 */

/** Étapes repliées : celles qui donnent la solution. */
const HIDDEN = new Set(['etape', 'conclusion']);

const EXTRA_CSS = `
html,body{height:auto}
body{overflow:auto}
.col{padding:28px clamp(14px,4vw,48px) 60px}
.st-head h1{font-size:1.5em;line-height:1.25;margin:0 0 4px}
.st-head p{margin:0 0 18px;color:var(--mute);font-size:15px}
.st-hint{border-left:4px solid var(--acc);background:var(--infobg);padding:8px 14px;border-radius:0 10px 10px 0;font-size:15px;margin:0 0 26px}
.st-step{margin:0 0 22px}
.st-step>summary{cursor:pointer;list-style:none;display:flex;gap:10px;align-items:center;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft);font-size:16px;font-weight:600;color:var(--ink2)}
.st-step>summary::-webkit-details-marker{display:none}
.st-step>summary::before{content:'▸';color:var(--acc)}
.st-step[open]>summary{margin-bottom:14px}
.st-step[open]>summary::before{content:'▾'}
.st-step>summary b{color:var(--acc)}
.st-foot{margin-top:40px;color:var(--mute);font-size:13px;text-align:center}
.katex-mathml{display:contents}
math[display=block],.md math{font-size:1.1em}
.mi math{font-size:1.05em}
@media print{.st-hint{display:none}.st-step>summary{display:none}.st-step>*{display:block}}
`;

/** Lettres à part dans les alphabets mathématiques d'Unicode (déjà présentes ailleurs dans Unicode). */
const HOLES: Record<string, Record<string, string>> = {
  'double-struck': { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' },
  script: { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' },
  fraktur: { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }
};
/** Premiers points de code (A, a, 0) de chaque alphabet. */
const BASES: Record<string, [number, number, number?]> = {
  bold: [0x1d400, 0x1d41a, 0x1d7ce],
  'double-struck': [0x1d538, 0x1d552, 0x1d7d8],
  script: [0x1d49c, 0x1d4b6],
  fraktur: [0x1d504, 0x1d51e]
};

/**
 * Les navigateurs (MathML Core) ignorent `mathvariant` sauf « normal » : ℝ, 𝒞, 𝐮… sont
 * remplacés par les caractères mathématiques d'Unicode correspondants.
 */
export function mathVariant(text: string, variant: string): string {
  const base = BASES[variant];
  if (!base) return text;
  return [...text]
    .map((ch) => {
      const hole = HOLES[variant]?.[ch];
      if (hole) return hole;
      const c = ch.charCodeAt(0);
      if (c >= 65 && c <= 90) return String.fromCodePoint(base[0] + c - 65);
      if (c >= 97 && c <= 122) return String.fromCodePoint(base[1] + c - 97);
      if (c >= 48 && c <= 57 && base[2] !== undefined) return String.fromCodePoint(base[2] + c - 48);
      return ch;
    })
    .join('');
}

/** Retire ce qui ne sert qu'au tableau animé (KaTeX HTML doublant le MathML, marqueurs de pause). */
function clean(root: HTMLElement): void {
  for (const e of root.querySelectorAll('.katex-html, .pz')) e.remove();
  for (const e of root.querySelectorAll('mi[mathvariant], mn[mathvariant], mtext[mathvariant]')) {
    const v = e.getAttribute('mathvariant') ?? '';
    if (!BASES[v]) continue;
    e.textContent = mathVariant(e.textContent ?? '', v);
    e.setAttribute('mathvariant', 'normal');
  }
}

/**
 * Document HTML complet de la correction élève.
 * `css` : feuilles de style du tableau (thème + board.css), insérées telles quelles.
 */
export function studentHtml(lesson: Lesson, title: string, css: string, when = new Date()): string {
  const doc = document;
  const col = doc.createElement('main');
  col.className = 'col';
  const head = doc.createElement('header');
  head.className = 'st-head';
  const h1 = doc.createElement('h1');
  h1.textContent = title;
  const sub = doc.createElement('p');
  sub.textContent = [lesson.meta.chapitre, lesson.meta.niveau].filter(Boolean).join(' · ') || 'Correction';
  head.append(h1, sub);
  const hint = doc.createElement('p');
  hint.className = 'st-hint';
  hint.textContent =
    'Cherche chaque question seul d’abord, puis ouvre les étapes une par une pour vérifier ton raisonnement.';
  col.append(head, hint);

  if (lesson.enonce) col.append(renderEnonce(lesson.enonce, lesson.meta.niveau));
  lesson.steps.forEach((s, i) => {
    if (s.kind === 'page') return;
    const card = renderStep(s, i);
    card.classList.add('done');
    if (!HIDDEN.has(s.kind)) {
      col.append(card);
      return;
    }
    const d = doc.createElement('details');
    d.className = 'st-step';
    const sum = doc.createElement('summary');
    const b = doc.createElement('b');
    b.textContent = s.big;
    const t = doc.createElement('span');
    const label = plainText(parseInline(s.title));
    if (label && s.title !== s.big) renderInline(parseInline(s.title), t);
    else t.textContent = s.kind === 'conclusion' ? 'Conclusion' : 'Étape suivante';
    sum.append(b, t);
    d.append(sum, card);
    col.append(d);
  });
  const foot = doc.createElement('p');
  foot.className = 'st-foot';
  foot.textContent = `Correction produite avec Studio Tableau le ${when.toLocaleDateString('fr-FR')}.`;
  col.append(foot);
  clean(col);
  // assemblé en texte : un <style> créé dans un document de la page serait soumis à sa CSP
  const esc = doc.createElement('span');
  esc.textContent = title;
  return [
    '<!DOCTYPE html>',
    '<html lang="fr" data-skin="blanc">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc.innerHTML}</title>`,
    `<style>${(css + EXTRA_CSS).replace(/<\/style/gi, '<\\/style')}</style>`,
    '</head>',
    `<body>${col.outerHTML}</body>`,
    '</html>'
  ].join('\n');
}
