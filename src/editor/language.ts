/**
 * Coloration du format des cours (.tableau.md) pour CodeMirror : un analyseur ligne par ligne
 * (StreamLanguage), sans DOM. Les noms de styles sont ceux de @lezer/highlight.
 */
import { StreamLanguage, type StreamParser } from '@codemirror/language';

interface State {
  /** En-tête « --- … --- » en cours. */
  front: boolean;
  /** Le fichier a déjà commencé (l'en-tête n'est accepté qu'en première ligne). */
  started: boolean;
  /** Formule centrée « $$ … $$ » ouverte. */
  math: boolean;
  /** Bloc @tableau, @courbe, @figure ou @circuit ouvert. */
  graph: boolean;
}

export const tableauParser: StreamParser<State> = {
  name: 'tableau',
  startState: () => ({ front: false, started: false, math: false, graph: false }),
  copyState: (s) => ({ ...s }),
  token(stream, s) {
    const sol = stream.sol();
    if (sol) {
      const first = !s.started;
      s.started = true;
      if (stream.match(/^---\s*$/)) {
        if (first) s.front = true;
        else if (s.front) s.front = false;
        return 'meta';
      }
      if (s.front) {
        if (stream.match(/^[\wÀ-ÿ-]+\s*:/)) return 'propertyName';
        stream.skipToEnd();
        return 'string';
      }
      if (stream.match(/^:::\s*$/)) return 'keyword';
      if (stream.match(/^:::\s*/)) {
        stream.match(/^[^\s]+/);
        return 'keyword';
      }
      if (stream.match(/^\s*\$\$/)) {
        s.math = !s.math;
        return 'keyword';
      }
      if (
        stream.match(
          /^\s*@(tableau|courbe|figure|circuit|mecanique|mécanique|animation|chimie|genetique|génétique|onde|optique|schema|schéma|3d|scene3d|diagramme|champ)\b/
        )
      ) {
        s.graph = true;
        return 'keyword';
      }
      if (stream.match(/^\s*@fin\b/)) {
        s.graph = false;
        return 'keyword';
      }
      if (stream.match(/^\s*@pause\b/)) return 'keyword';
      if (stream.match(/^\s*>\s*prof\s*:/i)) {
        stream.skipToEnd();
        return 'comment';
      }
      if (stream.match(/^\s*#\s.*/)) return 'heading';
      if (stream.match(/^\s*(hauteur\s*:)/i)) return 'propertyName';
      if (s.graph && stream.match(/^\s*[^:;|]+:/)) return 'propertyName';
      if (stream.match(/^\s*([-*]|\d+\.)\s/)) return 'list';
    }
    if (s.front) {
      stream.skipToEnd();
      return 'string';
    }
    if (s.math) {
      if (stream.match(/^.*?\$\$/)) {
        s.math = false;
        return 'string';
      }
      if (stream.match(/^\\pause\b/)) return 'keyword';
      stream.next();
      return 'string';
    }
    if (s.graph) {
      if (stream.match(/^[;|]/)) return 'punctuation';
      if (stream.match(/^[hmb]:/)) return 'atom';
      stream.next();
      return 'number';
    }
    if (stream.match(/^\$[^$]+\$/)) return 'string';
    if (stream.match(/^\*\*[^*]+\*\*/)) return 'strong';
    if (stream.match(/^\*[^*]+\*/)) return 'emphasis';
    if (stream.match(/^==[^=]+==/)) return 'special';
    if (stream.match(/^`[^`]+`/)) return 'monospace';
    if (stream.match(/^@pause\b/)) return 'keyword';
    stream.next();
    return null;
  }
};

export const tableauLanguage = StreamLanguage.define(tableauParser);
