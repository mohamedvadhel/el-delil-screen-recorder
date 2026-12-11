import { describe, expect, it } from 'vitest';
import { compile, evalConst, ExprError } from '../../src/core';

const f = (s: string, x = 0): number => compile(s)(x);

describe('compile', () => {
  it('respecte les priorités', () => {
    expect(f('1+2*3')).toBe(7);
    expect(f('(1+2)*3')).toBe(9);
    expect(f('2^3^2')).toBe(512);
    expect(f('-x^2', 3)).toBe(-9);
    expect(f('2^-1')).toBe(0.5);
  });
  it('gère la multiplication implicite', () => {
    expect(f('2x', 3)).toBe(6);
    expect(f('3(x+1)', 1)).toBe(6);
    expect(f('(x+1)(x-1)', 3)).toBe(8);
    expect(f('2ln(e)')).toBeCloseTo(2);
  });
  it('connaît les fonctions et les constantes', () => {
    expect(f('ln(e^2)')).toBeCloseTo(2);
    expect(f('exp(0)')).toBe(1);
    expect(f('sqrt(16)')).toBe(4);
    expect(f('abs(-3)')).toBe(3);
    expect(f('cos(pi)')).toBeCloseTo(-1);
    expect(f('π')).toBeCloseTo(Math.PI);
    expect(f('log(100)')).toBeCloseTo(2);
  });
  it('accepte la virgule décimale et les signes typographiques', () => {
    expect(f('0,5 × 4')).toBe(2);
    expect(f('3 − 1')).toBe(2);
  });
  it('calcule la fonction du sujet', () => {
    const g = compile('x - ln(2) + ln(1 + e^(-2x))');
    expect(g(0)).toBeCloseTo(0);
    expect(g(Math.LN2)).toBeCloseTo(Math.log(5 / 4));
  });
  it('rejette les expressions invalides', () => {
    for (const bad of ['', '1+', '(1+2', 'foo(x)', 'x$', '1..2', ')('])
      expect(() => compile(bad), bad).toThrow(ExprError);
  });
  it('ne peut pas exécuter de code', () => {
    for (const bad of ['alert(1)', 'constructor', 'x.constructor', 'this', 'process'])
      expect(() => compile(bad), bad).toThrow(ExprError);
  });
  it('borne la taille et l’imbrication', () => {
    expect(() => compile('1+'.repeat(400) + '1')).toThrow(/trop longue/);
    expect(() => compile('('.repeat(240) + '1' + ')'.repeat(240))).toThrow(/imbriquée/);
  });
});

describe('evalConst', () => {
  it('évalue une constante', () => {
    expect(evalConst('ln(2)')).toBeCloseTo(Math.LN2);
  });
  it('refuse x et les valeurs non finies', () => {
    expect(() => evalConst('x+1')).toThrow(/sans x/);
    expect(() => evalConst('1/0')).toThrow(/non finie/);
  });
});
