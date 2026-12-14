/**
 * Expressions mathématiques « calculatrice » pour tracer des courbes : x, nombres, + - * / ^, parenthèses,
 * ln, log, exp, sqrt, abs, sin, cos, tan, arctan, ent, e, pi, multiplication implicite (2x, 3(x+1)).
 *
 * Sécurité : analyse descendante maison ; aucune évaluation de code (ni eval, ni new Function).
 */

export class ExprError extends Error {
  override name = 'ExprError';
}

export type Fn = (x: number) => number;

const FUNCS: Record<string, (v: number) => number> = {
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  sqrt: Math.sqrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  arctan: Math.atan,
  atan: Math.atan,
  ent: Math.floor
};
/** Ordre important : les mots longs d'abord (« exp » avant « e »). */
const WORDS = ['arctan', 'sqrt', 'atan', 'exp', 'abs', 'sin', 'cos', 'tan', 'ent', 'ln', 'log', 'pi', 'e', 'x'];

type Tok =
  | { t: 'n'; v: number }
  | { t: 'id'; v: string }
  | { t: 'f'; v: string }
  | { t: '+' | '-' | '*' | '/' | '^' | '(' | ')' };

const MAX_LENGTH = 500;

function tokenize(src: string, names?: ReadonlySet<string>): Tok[] {
  const s = src
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/[×·]/g, '*')
    .replace(/[−–]/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt');
  if (!s) throw new ExprError('expression vide');
  if (s.length > MAX_LENGTH) throw new ExprError('expression trop longue');
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s.charAt(i);
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s.charAt(j))) j++;
      const raw = s.slice(i, j);
      const v = Number(raw);
      if (!Number.isFinite(v)) throw new ExprError(`nombre invalide « ${raw} »`);
      toks.push({ t: 'n', v });
      i = j;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Z]/.test(s.charAt(j))) j++;
      const w = s.slice(i, j).toLowerCase();
      // Les simulations emploient des noms entiers (vitesse, xa...). Ne pas découper une faute en produits.
      if (names) {
        if (Object.hasOwn(FUNCS, w)) toks.push({ t: 'f', v: w });
        else if (w === 'e' || w === 'pi' || names.has(w)) toks.push({ t: 'id', v: w });
        else throw new ExprError('Symbole inconnu « ' + w + ' »');
        i = j;
        continue;
      }
      let k = 0;
      while (k < w.length) {
        const m = WORDS.find((n) => w.startsWith(n, k));
        if (!m) throw new ExprError(`symbole inconnu « ${w.slice(k)} »`);
        if (m in FUNCS) toks.push({ t: 'f', v: m });
        else toks.push({ t: 'id', v: m });
        k += m.length;
      }
      i = j;
      continue;
    }
    if (c === '+' || c === '-' || c === '*' || c === '/' || c === '^' || c === '(' || c === ')') {
      toks.push({ t: c });
      i++;
      continue;
    }
    throw new ExprError(`caractère inattendu « ${c} »`);
  }
  // multiplication implicite : 2x, 2(x+1), )(, x ln(x)…
  const out: Tok[] = [];
  for (const b of toks) {
    const a = out[out.length - 1];
    if (
      a &&
      (a.t === 'n' || a.t === 'id' || a.t === ')') &&
      (b.t === 'n' || b.t === 'id' || b.t === 'f' || b.t === '(')
    )
      out.push({ t: '*' });
    out.push(b);
  }
  return out;
}

/** Compile une expression en fonction de x. Lève ExprError si l'expression est invalide. */
export function compile(src: string): Fn {
  return parse<number>(tokenize(src), () => (x) => x);
}
export function reserved(name: string) {
  return name === 'pi' || name === 'e' || Object.hasOwn(FUNCS, name);
}
export function formula(src: string, names: ReadonlySet<string>) {
  return parse<Record<string, number>>(tokenize(src, names), (name) => (scope) => scope[name] ?? NaN);
}
function parse<TValue>(T: Tok[], variable: (name: string) => (x: TValue) => number) {
  type Eval = (x: TValue) => number;
  let p = 0;
  let depth = 0;
  const eat = (t: Tok['t']): boolean => {
    if (T[p]?.t === t) {
      p++;
      return true;
    }
    return false;
  };
  const guard = (): void => {
    if (++depth > 200) throw new ExprError('expression trop imbriquée');
  };
  const expr = (): Eval => {
    guard();
    let a = term();
    for (;;) {
      if (eat('+')) {
        const l = a,
          r = term();
        a = (x) => l(x) + r(x);
      } else if (eat('-')) {
        const l = a,
          r = term();
        a = (x) => l(x) - r(x);
      } else {
        depth--;
        return a;
      }
    }
  };
  const term = (): Eval => {
    let a = unary();
    for (;;) {
      if (eat('*')) {
        const l = a,
          r = unary();
        a = (x) => l(x) * r(x);
      } else if (eat('/')) {
        const l = a,
          r = unary();
        a = (x) => l(x) / r(x);
      } else return a;
    }
  };
  const unary = (): Eval => {
    guard();
    let r: Eval;
    if (eat('-')) {
      const u = unary();
      r = (x) => -u(x);
    } else if (eat('+')) r = unary();
    else r = power();
    depth--;
    return r;
  };
  const power = (): Eval => {
    const b = atom();
    if (eat('^')) {
      const e = unary();
      return (x) => Math.pow(b(x), e(x));
    }
    return b;
  };
  const atom = (): Eval => {
    const t = T[p++];
    if (!t) throw new ExprError('expression incomplète');
    switch (t.t) {
      case 'n': {
        const v = t.v;
        return () => v;
      }
      case 'id':
        return t.v === 'e' ? () => Math.E : t.v === 'pi' ? () => Math.PI : variable(t.v);
      case 'f': {
        const f = FUNCS[t.v];
        if (!f) throw new ExprError(`fonction inconnue « ${t.v} »`);
        const a = power();
        return (x) => f(a(x));
      }
      case '(': {
        const e = expr();
        if (!eat(')')) throw new ExprError('parenthèse fermante manquante');
        return e;
      }
      default:
        throw new ExprError('expression invalide');
    }
  };
  const f = expr();
  if (p < T.length) throw new ExprError('expression invalide');
  return f;
}

/** Évalue une expression constante (ex. « ln(2) »). */
export function evalConst(src: string): number {
  if (tokenize(src).some((t) => t.t === 'id' && t.v === 'x'))
    throw new ExprError(`« ${src} » doit être un nombre, sans x`);
  const v = compile(src)(0);
  if (!Number.isFinite(v)) throw new ExprError(`valeur non finie « ${src} »`);
  return v;
}
