/**
 * Base locale (IndexedDB via Dexie) : cours, annotations par cours, valeurs diverses.
 * Rien ne quitte l'appareil.
 */
import { Dexie, type Table } from 'dexie';
import type { InkJSON } from '../ink/model';
import type { LessonRow } from './backup';

export interface InkRow {
  lessonId: string;
  data: InkJSON;
  updatedAt: number;
}

export interface KvRow {
  k: string;
  v: unknown;
}

export class StudioDB extends Dexie {
  lessons!: Table<LessonRow, string>;
  ink!: Table<InkRow, string>;
  kv!: Table<KvRow, string>;

  constructor(name = 'studio-tableau') {
    super(name);
    this.version(1).stores({ lessons: 'id, updatedAt', ink: 'lessonId', kv: 'k' });
  }
}

let instance: StudioDB | null = null;
export function db(): StudioDB {
  instance ??= new StudioDB();
  return instance;
}

let persistAsked = false;
/** Demande un stockage durable (évite que Safari efface les données d'une application peu utilisée). */
export function askPersist(): void {
  if (persistAsked) return;
  persistAsked = true;
  void navigator.storage?.persist?.().catch(() => false);
}
