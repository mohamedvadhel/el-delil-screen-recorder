import { describe, expect, it } from 'vitest';
import { Chrono, chaptersText, formatTime, videoName } from '../../src/record/chapters';
import { isPresenter } from '../../src/presenter/channel';

describe('chrono et chapitres', () => {
  it('formate les durées', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(75_400)).toBe('01:15');
    expect(formatTime(3_723_000)).toBe('1:02:03');
    expect(formatTime(-5)).toBe('00:00');
  });

  it('produit des chapitres YouTube valides', () => {
    const text = chaptersText(
      [
        { t: 2_000, title: 'Introduction' },
        { t: 30_000, title: 'Q1 · Monotonie' },
        { t: 31_000, title: 'Q1 · Monotonie' },
        { t: 35_000, title: '1.1 Trop court' },
        { t: 41_000, title: '1.2 Initialisation' },
        { t: 95_000, title: '1.3 Hérédité' },
        { t: 99_000, title: 'Fin trop courte' }
      ],
      100_000
    );
    // « Q1 » n'a duré que 5 s : sa place revient au chapitre suivant ; la fin trop courte est fusionnée
    expect(text.split('\n')).toEqual(['00:00 Introduction', '00:30 1.1 Trop court', '00:41 1.2 Initialisation']);
    expect(chaptersText([], 10_000)).toBe('');
    expect(chaptersText([{ t: 500, title: 'Seul' }], 3_000)).toBe('00:00 Seul');
  });

  it('nomme les fichiers sans accents ni caractères spéciaux', () => {
    const d = new Date(2026, 11, 11, 20, 5);
    expect(videoName('Rattrapage 2026 — Exercice 1', d, 'mp4')).toBe('rattrapage-2026-exercice-1-2026-12-11-20h05.mp4');
    expect(videoName('???', d, 'webm')).toBe('cours-2026-12-11-20h05.webm');
  });

  it('chronomètre en excluant les pauses', () => {
    let now = 1000;
    const c = new Chrono(() => now);
    expect(c.elapsed).toBe(0);
    c.start();
    now = 6000;
    c.pause();
    c.pause();
    now = 20_000;
    expect(c.elapsed).toBe(5000);
    c.resume();
    c.resume();
    now = 23_000;
    expect(c.elapsed).toBe(8000);
    expect(c.stop()).toBe(8000);
    expect(c.running).toBe(false);
    c.resume();
    expect(c.elapsed).toBe(0);
  });

  it('reconnaît la fenêtre présentateur', () => {
    expect(isPresenter('?presentateur')).toBe(true);
    expect(isPresenter('?x=1')).toBe(false);
  });
});
