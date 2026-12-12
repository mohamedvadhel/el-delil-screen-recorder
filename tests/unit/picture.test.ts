import { describe, expect, it } from 'vitest';
import {
  cropSide,
  hitPicture,
  inkFromJSON,
  inkToJSON,
  normAngle,
  pictureBox,
  pictureFromJSON,
  pictureSize,
  type Picture
} from '../../src/ink/model';

const SRC = 'data:image/png;base64,iVBORw0KGgo=';
const pic = (o: Partial<Picture> = {}): Picture => ({
  id: 'img-1',
  src: SRC,
  ratio: 0.5,
  x: 0.5,
  y: 0.5,
  w: 0.4,
  rot: 0,
  crop: [0, 0, 0, 0],
  ...o
});

describe('images posées sur le tableau', () => {
  it('mesure la partie visible et sa boîte, même tournée', () => {
    expect(pictureSize(pic({ crop: [0.25, 0, 0.25, 0.5] }))).toEqual({ w: 0.2, h: 0.1 });
    const b = pictureBox(pic({ rot: 90 }));
    expect(b.maxX - b.minX).toBeCloseTo(0.2);
    expect(b.maxY - b.minY).toBeCloseTo(0.4);
  });

  it('touche la partie visible seulement', () => {
    const p = pic({ rot: 90 });
    expect(hitPicture(p, 0.5, 0.68)).toBe(true);
    expect(hitPicture(p, 0.68, 0.5)).toBe(false);
  });

  it('rogne un bord sans bouger le bord opposé', () => {
    const p = cropSide(pic(), 0, 0.1);
    expect(p.crop[0]).toBeCloseTo(0.25);
    // le centre avance de la moitié : le bord droit reste à 0,7
    expect(p.x + pictureSize(p).w / 2).toBeCloseTo(0.7);
    // tourné de 90° : rogner « à gauche » de l'image remonte vers le haut de l'écran
    const q = cropSide(pic({ rot: 90 }), 0, 0.1);
    expect(q.x).toBeCloseTo(0.5);
    expect(q.y).toBeCloseTo(0.55);
  });

  it('garde toujours une partie visible (une phrase)', () => {
    const p = cropSide(cropSide(pic(), 0, 1), 2, 1);
    expect(pictureSize(p).w).toBeGreaterThan(0);
    expect(p.crop[0] + p.crop[2]).toBeLessThanOrEqual(0.98 + 1e-9);
  });

  it('ramène les angles dans ]-180, 180]', () => {
    expect(normAngle(270)).toBe(-90);
    expect(normAngle(-190)).toBe(170);
    expect(normAngle(180)).toBe(180);
  });

  it('enregistre et relit les images, refuse les sources douteuses', () => {
    const d = inkFromJSON(null);
    d.pics?.set('etape-1', [pic({ rot: 12.34, crop: [0.1, 0, 0, 0.2] })]);
    const back = inkFromJSON(JSON.parse(JSON.stringify(inkToJSON(d))));
    expect(back.pics?.get('etape-1')?.[0]).toMatchObject({ id: 'img-1', rot: 12.3, crop: [0.1, 0, 0, 0.2] });
    expect(pictureFromJSON({ ...pic(), src: 'https://exemple.fr/a.png' })).toBeNull();
    expect(pictureFromJSON({ ...pic(), src: 'data:image/svg+xml;base64,PHN2Zz4=' })).toBeNull();
    expect(pictureFromJSON({ ...pic(), crop: [0.6, 0, 0.6, 0] })).toBeNull();
    expect(inkToJSON(inkFromJSON(null)).pics).toBeUndefined();
  });
});

describe('images de rappel', () => {
  it('se placent à gauche, au centre ou à droite du calque', async () => {
    const { placePicture, isRecall, RECALL_PREFIX } = await import('../../src/ink/model');
    const p = pic({ w: 0.4, x: 0.1, y: 0.1 });
    expect(placePicture(p, 'centre', 0.6)).toMatchObject({ x: 0.5, y: 0.3 });
    expect(placePicture(p, 'gauche', 0.6).x).toBeCloseTo(0.23);
    expect(placePicture(p, 'droite', 0.6).x).toBeCloseTo(0.77);
    expect(isRecall(`${RECALL_PREFIX}abc`)).toBe(true);
    expect(isRecall('etape-1')).toBe(false);
  });
});
