import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RHYTHM,
  PAUSE_GROUPS,
  PAUSE_KEYS,
  PAUSE_PRESETS,
  matchPreset,
  matchSpeed,
  sanitizeRhythm
} from '../../src/engine/pauses';

describe('préférences de rythme', () => {
  it('chaque clé de pause a une ligne de réglage', () => {
    const rows = PAUSE_GROUPS.flatMap((g) => g.rows.map((r) => r.key));
    expect([...rows].sort()).toEqual([...PAUSE_KEYS].sort());
  });
  it('chaque préréglage définit toutes les clés', () => {
    for (const p of Object.values(PAUSE_PRESETS)) expect(Object.keys(p.map).sort()).toEqual([...PAUSE_KEYS].sort());
  });
  it('retrouve préréglages et vitesses', () => {
    expect(matchPreset(DEFAULT_RHYTHM.pauses)).toBe('demo');
    expect(matchPreset({ ...DEFAULT_RHYTHM.pauses, ',': 'stop' })).toBeNull();
    expect(matchSpeed(32)).toBe('normal');
    expect(matchSpeed(33)).toBeNull();
  });
  it('valide des données enregistrées corrompues ou hostiles', () => {
    expect(sanitizeRhythm(null)).toEqual(DEFAULT_RHYTHM);
    expect(sanitizeRhythm('texte')).toEqual(DEFAULT_RHYTHM);
    const r = sanitizeRhythm({
      cps: 9999,
      mathK: 'x',
      shortMs: -5,
      longMs: Number.NaN,
      pauses: { '=': 'aucun', ',': 'exploser', __proto__: { '.': 'stop' } },
      pos: 'apres',
      inline: 'oui',
      badge: false
    });
    expect(r.cps).toBe(160);
    expect(r.mathK).toBe(1);
    expect(r.shortMs).toBe(100);
    expect(r.longMs).toBe(DEFAULT_RHYTHM.longMs);
    expect(r.pauses['=']).toBe('aucun');
    expect(r.pauses[',']).toBe(DEFAULT_RHYTHM.pauses[',']);
    expect(r.pauses['.']).toBe(DEFAULT_RHYTHM.pauses['.']);
    expect(r.pos).toBe('apres');
    expect(r.inline).toBe(false);
    expect(r.badge).toBe(false);
  });
  it('ne partage pas l’objet par défaut', () => {
    const r = sanitizeRhythm({});
    r.pauses['='] = 'aucun';
    expect(DEFAULT_RHYTHM.pauses['=']).toBe('stop');
  });
});
