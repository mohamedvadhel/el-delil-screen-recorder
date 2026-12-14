<script lang="ts">
  import { measure, measures } from '../core/workshop-measure';
  import { untrack } from 'svelte';
  import {
    empty,
    figure,
    position,
    problem,
    projected,
    removePoint,
    restore,
    snap,
    translate,
    radius,
    tools,
    topView,
    writeFigure,
    type Drawing,
    type Camera
  } from '../core/workshop';
  import type { Pt } from '../core/scene';
  import type { XYZ } from '../core/space';
  import { MAX_SOURCE_LENGTH, parseLesson } from '../core';
  import { library, updateSource } from './library-store.svelte';
  import { registerGesture } from '../render/gesture';
  const { line, close }: { line: number; close: (at?: number) => void } = $props();
  const source = untrack(() => library.current.source);
  const start = untrack(() => {
    const rows = source.split(/\r?\n/);
    return line ? restore(rows.slice(line, rows.indexOf('@fin', line))) : undefined;
  });
  let d = $state.raw<Drawing>(start?.d ?? empty());
  let camera = $state.raw<Camera>(start?.camera ?? topView);
  let mode = $state('point'),
    selected = $state(''),
    pick = $state<string[]>([]),
    error = $state(''),
    clean = $state(false);
  let active = $state(-1);
  let undo = $state.raw<Drawing[]>([]),
    redo = $state.raw<Drawing[]>([]);
  const current = $derived(d.points[selected]);
  const ids = $derived(Object.keys(d.points));
  const metric = $derived(measures.find((t) => t[0] === mode));
  const linkTool = $derived(tools.find((t) => t[0] === mode));
  const tool = $derived(metric ?? linkTool);
  const reading = $derived(measure(d));
  const items = $derived(figure(d, camera));
  const scale = $derived(reading?.marker ? Math.max(1, Math.hypot(...reading.marker.p) / 6) : 1);
  const project = $derived(projected(camera));
  const grid = Array.from({ length: 11 }, (_, i) => i - 5);
  const K = 32;
  const xy = ([x, y]: Pt) => [K * x, -K * y].join(',');
  const uv = ([x, y]: Pt) => [K * radius * x, -K * radius * y].join(',');
  const gridPos = (x: number, y: number) => xy(project(camera.elevation === 0 ? [x, 0, y] : [x, y, 0]));
  const hint = $derived(
    tool
      ? tool[1] +
          ' · ' +
          (metric
            ? metric[3]
            : mode === 'sphere'
              ? 'centre puis point de surface'
              : mode === 'pave'
                ? 'sommets opposés'
                : 'choisis ' + tool[2] + ' points') +
          ' (' +
          pick.length +
          '/' +
          tool[2] +
          ')'
      : mode === 'rotate'
        ? 'Glisse pour tourner la vue.'
        : active >= 0
          ? 'Glisse sur un bord pour déplacer l’objet et ses sommets.'
          : 'Touche la grille pour placer un point ou fais glisser un sommet.'
  );
  function choose(k: string) {
    mode = k;
    pick = [];
    error = '';
    active = -1;
  }
  function keep(before: Drawing) {
    if (before === d) return;
    undo = [...undo.slice(-79), before];
    redo = [];
  }
  function commit(next: Drawing) {
    error = problem(next);
    if (error) return false;
    const before = d;
    d = next;
    keep(before);
    return true;
  }
  function history(forward: boolean) {
    const stack = forward ? redo : undo;
    const next = stack.at(-1);
    if (!next) return;
    if (forward) {
      undo = [...undo, d];
      redo = redo.slice(0, -1);
    } else {
      redo = [...redo, d];
      undo = undo.slice(0, -1);
    }
    d = next;
    selected = '';
    choose('point');
  }
  export function key(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      if (clean) clean = false;
      else choose('point');
    }
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === 'z' || k === 'y') {
        e.preventDefault();
        history(e.shiftKey || k === 'y');
      }
    }
  }
  function select(id: string) {
    error = '';
    active = -1;
    selected = id;
    if (!tool) return;
    if (pick.includes(id)) {
      pick = pick.filter((p) => p !== id);
      return;
    }
    const group = [...pick, id];
    if (group.length < tool[2]) {
      pick = group;
      return;
    }
    if (metric) {
      if (commit({ ...d, measure: { kind: metric[0], ids: group } })) choose('point');
      else pick = [];
      return;
    }
    if (!linkTool) return;
    if (d.links.some((l) => l.kind === mode && l.ids.join() === group.join())) {
      error = 'Cet objet existe déjà.';
      pick = [];
      return;
    }
    if (d.links.length >= 24) {
      error = '24 objets maximum.';
      return;
    }
    if (commit({ ...d, links: [...d.links, { kind: linkTool[0], ids: group }] })) {
      choose('point');
      active = d.links.length - 1;
    } else pick = [];
  }
  function move(id: string, p: XYZ) {
    if (p.every((v, i) => d.points[id]?.[i] === v)) return;
    const next = { ...d, points: { ...d.points, [id]: p } };
    error = problem(next);
    if (!error) d = next;
  }
  function adjust(i: number, v: number) {
    if (!current) return;
    const before = d,
      p: XYZ = [...current];
    p[i] = snap(v);
    move(selected, p);
    keep(before);
  }
  function bind(svg: SVGSVGElement) {
    registerGesture(svg, (target, x, y) => {
      const inv = svg.getScreenCTM()?.inverse();
      if (!inv) return;
      const local = (x: number, y: number): Pt => {
        const p = new DOMPoint(x, y).matrixTransform(inv);
        return [p.x / K, -p.y / K];
      };
      const [sx, sy] = local(x, y);
      const initial = camera;
      if (mode === 'rotate' || clean)
        return {
          move(u, v) {
            const [a, b] = local(u, v);
            if (a === sx && b === sy) return;
            camera = {
              azimut: ((Math.round(initial.azimut - (a - sx) * 12) + 540) % 360) - 180,
              elevation: Math.max(15, Math.min(90, Math.round((initial.elevation || 15) + (b - sy) * 10)))
            };
          }
        };
      const linkIndex = Number(target.closest('[data-link]')?.getAttribute('data-link'));
      const link = d.links[linkIndex];
      if (link && !tool) {
        const before = d;
        active = linkIndex;
        selected = '';
        error = '';
        return {
          move(u, v) {
            const [a, b] = local(u, v);
            const delta = position([a - sx, b - sy], initial, [0, 0, 0]);
            if (delta.every((x) => x === 0)) {
              d = before;
              return;
            }
            const next = translate(before, link.ids, delta);
            if (next === before) return;
            error = problem(next);
            if (!error) d = next;
          },
          end() {
            keep(before);
          }
        };
      }
      const id = target.closest('[data-vertex]')?.getAttribute('data-vertex');
      if (!id) {
        if (tool) {
          error = 'Choisis un sommet existant.';
          return;
        }
        if (ids.length >= 10) {
          error = '10 points maximum.';
          return;
        }
        const name = [...'ABCDEFGHIJ'].find((k) => !d.points[k]);
        const p = position([sx, sy], camera, [0, 0, 0]);
        if (!name) return;
        const [a, b] = project(p);
        if (Math.hypot(a - sx, b - sy) > 0.25) {
          error = 'Place le point dans la grille.';
          return;
        }
        if (commit({ ...d, points: { ...d.points, [name]: p } })) select(name);
        return;
      }
      const connecting = !!tool;
      select(id);
      const anchor = d.points[id];
      if (!anchor || connecting) return;
      const before = d,
        [px, py] = project(anchor);
      return {
        move(u, v) {
          const [a, b] = local(u, v);
          move(id, position([px + a - sx, py + b - sy], initial, anchor));
        },
        end() {
          keep(before);
        }
      };
    });
  }
  function leave() {
    if ((undo.length || redo.length) && !window.confirm('Fermer sans enregistrer les modifications de la figure ?'))
      return;
    close();
  }
  function save() {
    try {
      if (source !== library.current.source) throw Error('Le cours a changé. Ferme et rouvre l’atelier.');
      const result = writeFigure(source, line, d, camera);
      if (
        result.source.length > MAX_SOURCE_LENGTH ||
        parseLesson(result.source).diagnostics.some((x) => x.severity === 'error')
      )
        throw Error('Vérifie les erreurs du cours avant de sauvegarder.');
      updateSource(result.source);
      close(result.line);
    } catch (e) {
      error = e instanceof Error ? e.message : 'Enregistrement impossible';
    }
  }
</script>

<section class="atelier" class:clean aria-label="Atelier de géométrie">
  {#if !clean}
    <header>
      <strong>Atelier 3D</strong>
      <button data-atelier disabled={!undo.length} onclick={() => history(false)}>Annuler</button>
      <button data-atelier disabled={!redo.length} onclick={() => history(true)}>Rétablir</button>
      <button data-atelier onclick={() => (clean = true)}>Vue seule</button>
      <button class="save" disabled={!ids.length} onclick={save}>{line ? 'Enregistrer' : 'Ajouter au cours'}</button>
      <button onclick={leave}>Fermer</button>
    </header>
    <nav aria-label="Outils de construction">
      <button data-atelier aria-pressed={mode === 'point'} onclick={() => choose('point')}>Point</button>
      {#each tools as t (t[0])}
        <button data-atelier aria-pressed={mode === t[0]} onclick={() => choose(t[0])}>{t[1]}</button>
      {/each}
    </nav>
    <nav aria-label="Mesures et constructions">
      <strong>Mesurer</strong>
      {#each measures as t (t[0])}
        <button data-atelier aria-pressed={mode === t[0]} onclick={() => choose(t[0])}>{t[1]}</button>
      {/each}
      {#if reading}<button
          data-atelier
          onclick={() => {
            commit({ points: d.points, links: d.links });
            choose('point');
          }}
        >
          Sans mesure
        </button>{/if}
    </nav>
  {/if}
  <div class="work">
    <div class="drawing">
      {#if reading}<div class="reading">{reading.text}</div>{/if}
      <svg
        viewBox={[-240, -218, 480, 436].map((v) => v * scale).join(' ')}
        role="img"
        aria-label="Grille de construction"
        {@attach bind}
      >
        {#if !clean}
          {#each grid as n (n)}
            <polyline points={gridPos(-5, n) + ' ' + gridPos(5, n)} class:axis={n === 0} />
            <polyline points={gridPos(n, -5) + ' ' + gridPos(n, 5)} class:axis={n === 0} />
          {/each}
        {/if}
        <defs>
          <marker id="atelier-tip" orient="auto" markerWidth="6" markerHeight="6" refX="5" refY="3">
            <path d="M0 0L6 3L0 6Z" fill="var(--pen3)" />
          </marker>
        </defs>
        {#each items as group, index (index)}
          <g data-link={index} class:chosen={!clean && active === index}>
            {#each group as it, i (i)}
              {@const color =
                it.t === 'pause' || it.color === 1 ? 'var(--ink)' : it.color === 2 ? 'var(--pen2)' : 'var(--pen3)'}
              {#if it.t === 'path' || it.t === 'vec'}
                {@const path =
                  it.t === 'vec'
                    ? uv(it.a) + ' ' + uv(it.b)
                    : it.pts.map(uv).join(' ') + (it.closed && it.pts[0] ? ' ' + uv(it.pts[0]) : '')}
                <polyline class="hit" points={path} />
                <polyline
                  class="edge"
                  points={path}
                  stroke={color}
                  stroke-dasharray={it.t === 'path' && it.style === 'dash' ? '5 5' : undefined}
                  fill={it.t === 'path' && it.tint ? color : 'none'}
                  fill-opacity=".14"
                  marker-end={it.t === 'vec' ? 'url(#atelier-tip)' : undefined}
                />
              {:else if it.t === 'circle'}
                <circle class="hit" cx={it.c[0] * K * radius} cy={-it.c[1] * K * radius} r={it.r * K * radius} />
                <circle
                  class="edge"
                  cx={it.c[0] * K * radius}
                  cy={-it.c[1] * K * radius}
                  r={it.r * K * radius}
                  stroke={color}
                  fill="none"
                />
              {/if}
            {/each}
          </g>
        {/each}
        {#if reading}
          <g pointer-events="none">
            {#each reading.paths as path, i (i)}
              <polyline
                class="edge"
                points={path.map((p) => xy(project(p))).join(' ')}
                stroke="var(--pen3)"
                stroke-dasharray="4 3"
                fill="none"
              />
            {/each}
            {#if reading.marker}
              <g transform={'translate(' + xy(project(reading.marker.p)) + ')'}>
                <circle r="5" fill="var(--pen3)" /><text x="-15" y="15">{reading.marker.id}</text>
              </g>
            {/if}
          </g>
        {/if}
        {#each ids as id (id)}
          {@const p = d.points[id]}
          {#if p}
            {@const q = project(p)}
            <g data-vertex={id} transform={'translate(' + xy(q) + ')'}>
              {#if !clean && (id === selected || pick.includes(id) || d.links[active]?.ids.includes(id))}<circle
                  r="10"
                  fill="none"
                  stroke="var(--acc)"
                  stroke-width="2"
                />{/if}
              <circle r="4.5" fill="var(--pen2)" stroke="var(--bg)" />
              <text x="9" y="-9">{id}</text>
              <circle r="13" fill="transparent" />
            </g>
          {/if}
        {/each}
      </svg>
      {#if clean}<button class="return" data-atelier onclick={() => (clean = false)}>Modifier</button>
      {:else}
        <div class="views">
          <button data-atelier onclick={() => (camera = topView)}>Dessus</button>
          <button data-atelier onclick={() => (camera = { azimut: 0, elevation: 0 })}>Face</button>
          <button data-atelier onclick={() => (camera = { azimut: 32, elevation: 30 })}>Oblique</button>
          <button
            data-atelier
            aria-pressed={mode === 'rotate'}
            onclick={() => choose(mode === 'rotate' ? 'point' : 'rotate')}
          >
            Tourner
          </button>
        </div>
      {/if}
    </div>
    {#if !clean}
      <aside>
        <p class:bad={error} role="status">{error || hint}</p>
        <div class="vertices">
          {#each ids as id (id)}
            <button data-atelier aria-pressed={id === selected || pick.includes(id)} onclick={() => select(id)}>
              {id}
            </button>
          {/each}
        </div>
        {#if current}
          <strong>Point {selected}</strong>
          {#each ['x', 'y', 'z'] as axis, i (axis)}
            <div class="axisrow">
              <button
                data-atelier
                aria-label={'Diminuer ' + axis}
                onclick={() => adjust(i, (current?.[i] ?? 0) - 0.25)}
              >
                −
              </button>
              <label>
                {axis} = {current[i]}<input
                  aria-label={'Coordonnée ' + axis}
                  type="range"
                  min="-5"
                  max="5"
                  step=".25"
                  value={current[i]}
                  oninput={(e) => {
                    adjust(i, e.currentTarget.valueAsNumber);
                    e.currentTarget.value = String(current?.[i]);
                  }}
                />
              </label>
              <button
                data-atelier
                aria-label={'Augmenter ' + axis}
                onclick={() => adjust(i, (current?.[i] ?? 0) + 0.25)}
              >
                +
              </button>
            </div>
          {/each}
          <button
            onclick={() => {
              commit(removePoint(d, selected));
              selected = '';
              choose('point');
            }}
          >
            Retirer {selected} et ses liens
          </button>
        {/if}
        {#if d.links.length}<strong>Objets</strong>{/if}
        {#each d.links as link, i (i)}
          <div class="link">
            <button
              data-atelier
              aria-pressed={active === i}
              onclick={() => {
                choose('point');
                selected = '';
                active = i;
              }}
            >
              {tools.find((t) => t[0] === link.kind)?.[1]}
              {link.ids.join('')}
            </button>
            <button
              aria-label={'Retirer ' + link.ids.join('')}
              onclick={() => {
                commit({ ...d, links: d.links.filter((_, n) => i !== n) });
                active = -1;
              }}
            >
              ×
            </button>
          </div>
        {/each}
      </aside>
    {/if}
  </div>
</section>

<style>
  .atelier {
    position: absolute;
    inset: 0;
    z-index: 9;
    background: var(--bg);
    color: var(--ink);
    display: flex;
    flex-direction: column;
    overflow: auto;
    font:
      14px system-ui,
      sans-serif;
  }
  header,
  nav,
  .vertices,
  .views,
  .axisrow,
  .link {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }
  header,
  nav {
    padding: 7px 12px;
    background: var(--chrome);
    border-bottom: 1px solid var(--line);
  }
  header strong {
    margin-right: auto;
    font-size: 17px;
  }
  button {
    border: 1px solid var(--line);
    color: var(--ink);
    background: var(--fill);
    border-radius: 8px;
    padding: 7px 10px;
    min-height: 34px;
    cursor: pointer;
    font: inherit;
  }
  button:disabled {
    opacity: 0.45;
  }
  button:hover:not(:disabled) {
    border-color: var(--acc);
  }
  button[aria-pressed='true'],
  .save {
    background: var(--acc);
    color: var(--acc-ink);
  }
  .work {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 218px;
    flex: 1;
    min-height: 240px;
  }
  .reading {
    font: 600 18px system-ui;
    font-variant-numeric: tabular-nums;
    padding: 8px;
    text-align: center;
    color: var(--pen3);
  }
  .drawing {
    display: flex;
    flex-direction: column;
    position: relative;
    align-items: center;
    min-height: 0;
  }
  svg {
    width: 100%;
    flex: 1;
    min-height: 0;
    touch-action: none;
    user-select: none;
    cursor: crosshair;
  }
  polyline:not(.edge, .hit) {
    stroke: var(--ink);
    opacity: 0.14;
    fill: none;
    stroke-width: 0.85;
  }
  polyline.axis {
    opacity: 0.45;
  }
  [data-link] :is(.edge, circle) {
    pointer-events: stroke;
  }
  .hit {
    fill: none;
    stroke: transparent;
    stroke-width: 13;
    pointer-events: stroke;
  }
  .chosen .edge {
    stroke: var(--acc);
    stroke-width: 3;
  }
  .edge {
    stroke-width: 2;
    stroke-linejoin: round;
  }
  text {
    fill: var(--ink);
    font:
      italic 16px Georgia,
      serif;
    paint-order: stroke;
    stroke: var(--bg);
    stroke-width: 3px;
  }
  g {
    cursor: grab;
  }
  .views {
    padding: 6px;
    justify-content: center;
  }
  aside {
    padding: 12px;
    border-left: 1px solid var(--line);
    overflow: auto;
    background: var(--chrome);
  }
  aside strong {
    display: block;
    margin: 12px 0 6px;
  }
  aside p {
    margin: 0 0 10px;
    color: var(--ink2);
    line-height: 1.45;
  }
  .bad {
    color: var(--pen3);
  }
  .axisrow,
  .link {
    flex-wrap: nowrap;
    margin-bottom: 7px;
  }
  .axisrow label,
  .link button:first-child {
    flex: 1;
    min-width: 0;
  }
  input {
    width: 100%;
    accent-color: var(--acc);
    display: block;
    margin: 0;
  }
  .clean .work {
    grid-template-columns: 1fr;
  }
  .return {
    position: absolute;
    right: 10px;
    bottom: 10px;
    opacity: 0.5;
  }
  @media (max-width: 740px) {
    .work {
      grid-template-columns: 1fr;
      grid-template-rows: minmax(280px, 1fr) auto;
    }
    .clean .work {
      grid-template-rows: 1fr;
    }
    aside {
      max-height: 170px;
      border-top: 1px solid var(--line);
    }
  }
</style>
