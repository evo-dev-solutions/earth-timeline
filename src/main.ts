// Interface: globe, year slider, playback, filters, event list and details. State is mirrored in the URL (?year=&event=).
import { LANG_NAMES, LANGS, applyStatic, detectLang, isLang, lang, onLang, pick, setLang, t } from './i18n';
import { CATEGORIES, EVENTS, type Category, type HistEvent } from './events';
import { distanceKm, dragView, lerpView, wrapLon, clampLat, type View } from './geo';
import { CATEGORY_COLORS, drawGlobe, hitTest, type Marker } from './globe';
import {
  MAX_YEAR,
  currentEvent,
  eraKey,
  formatYear,
  markerAlpha,
  sliderToYear,
  stepEvent,
  visibleEvents,
  yearToSlider,
} from './timeline';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
};

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  year: MAX_YEAR,
  view: { lon: 20, lat: 25 } as View,
  selected: null as HistEvent | null,
  categories: new Set<Category>(CATEGORIES),
  query: '',
  playing: false,
};

let markers: Marker[] = [];
let tween: { from: View; to: View; start: number } | null = null;
let frame = 0;
let lastPlay = 0;

const canvas = $<HTMLCanvasElement>('globe');
const ctx = canvas.getContext('2d');

function palette(): Parameters<typeof drawGlobe>[6] {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string): string => css.getPropertyValue(name).trim() || fallback;
  return {
    ocean: v('--ocean', '#0b3a53'),
    land: v('--land', '#cfe8e4'),
    grid: v('--grid', 'rgba(255,255,255,0.18)'),
    marker: v('--accent', '#0e7490'),
    selected: v('--fg', '#ffffff'),
    label: v('--fg', '#ffffff'),
  };
}

function filtered(): HistEvent[] {
  return visibleEvents(EVENTS, { year: state.year, categories: state.categories, query: state.query });
}

function draw(): void {
  if (!ctx) return;
  const dpr = devicePixelRatio || 1;
  const size = canvas.clientWidth || 560;
  if (canvas.width !== Math.round(size * dpr)) {
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const evs = filtered().map((event) => ({ event, alpha: markerAlpha(event.year, state.year) }));
  markers = drawGlobe(ctx, size, size, state.view, evs, state.selected, palette());
}

function schedule(): void {
  if (!frame) frame = requestAnimationFrame(tick);
}

function tick(now: number): void {
  frame = 0;
  if (tween) {
    const k = Math.min(1, (now - tween.start) / 700);
    const ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    state.view = lerpView(tween.from, tween.to, ease);
    if (k >= 1) tween = null;
  }
  if (state.playing && now - lastPlay > 60) {
    lastPlay = now;
    const pos = yearToSlider(state.year) + 2;
    if (pos >= 1000) {
      setYear(MAX_YEAR);
      setPlaying(false);
    } else setYear(sliderToYear(pos));
  }
  draw();
  if (tween || state.playing) schedule();
}

function focus(e: HistEvent): void {
  const to = { lon: wrapLon(e.lon), lat: clampLat(e.lat * 0.8) };
  if (reduceMotion) state.view = to;
  else tween = { from: { ...state.view }, to, start: performance.now() };
  schedule();
}

function select(e: HistEvent | null, rotate = true): void {
  state.selected = e;
  if (e) {
    if (e.year > state.year) setYear(e.year);
    if (rotate) focus(e);
  }
  renderDetails();
  renderList();
  syncUrl();
  schedule();
}

function setYear(y: number): void {
  state.year = Math.max(-10000, Math.min(MAX_YEAR, Math.round(y)));
  if (state.selected && state.selected.year > state.year) state.selected = null;
  $<HTMLInputElement>('year').value = String(Math.round(yearToSlider(state.year)));
  renderTime();
  renderList();
  renderDetails();
  syncUrl();
  schedule();
}

function setPlaying(on: boolean): void {
  state.playing = on;
  const b = $('play');
  b.textContent = t(on ? 'pause' : 'play');
  b.setAttribute('aria-pressed', String(on));
  if (on) {
    if (state.year >= MAX_YEAR) setYear(-10000);
    schedule();
  }
}

function renderTime(): void {
  $('year-out').textContent = formatYear(state.year, lang());
  $('era').textContent = t(eraKey(state.year));
  const n = filtered().length;
  $('count').textContent = t('shown', { n });
  canvas.setAttribute('aria-label', t('globeLabel', { n, year: formatYear(state.year, lang()) }));
}

function renderDetails(): void {
  const box = $('details');
  box.replaceChildren();
  const e = state.selected;
  if (!e) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = t('noSelection');
    box.append(p);
    return;
  }
  const h = document.createElement('h3');
  h.textContent = pick(e.title);
  const meta = document.createElement('p');
  meta.className = 'meta';
  const dot = document.createElement('span');
  dot.className = 'dot';
  dot.style.background = CATEGORY_COLORS[e.category];
  meta.append(dot, `${formatYear(e.year, lang(), e.approx)} · ${pick(e.place)} · ${t('cat_' + e.category)}`);
  const body = document.createElement('p');
  body.textContent = pick(e.text);
  box.append(h, meta, body);
  const list = filtered();
  const i = list.indexOf(e);
  const prev = i > 0 ? list[i - 1] : undefined;
  if (prev) {
    const d = document.createElement('p');
    d.className = 'muted';
    d.textContent = t('distance', { km: Math.round(distanceKm(prev.lat, prev.lon, e.lat, e.lon)).toLocaleString(lang()) });
    box.append(d);
  }
}

function renderList(): void {
  const ol = $('list');
  ol.replaceChildren();
  const list = filtered();
  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = t('listEmpty');
    ol.append(li);
    return;
  }
  for (const e of [...list].reverse()) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset['id'] = e.id;
    if (state.selected?.id === e.id) b.setAttribute('aria-current', 'true');
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = CATEGORY_COLORS[e.category];
    const when = document.createElement('span');
    when.className = 'when';
    when.textContent = formatYear(e.year, lang(), e.approx);
    b.append(dot, when, ' ', pick(e.title));
    b.addEventListener('click', () => select(e));
    li.append(b);
    ol.append(li);
  }
}

function renderCats(): void {
  const box = $('cats');
  box.replaceChildren();
  for (const c of CATEGORIES) {
    const label = document.createElement('label');
    label.className = 'cat';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = state.categories.has(c);
    input.dataset['cat'] = c;
    input.addEventListener('change', () => {
      if (input.checked) state.categories.add(c);
      else state.categories.delete(c);
      if (state.selected && !state.categories.has(state.selected.category)) state.selected = null;
      renderTime();
      renderList();
      renderDetails();
      schedule();
    });
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = CATEGORY_COLORS[c];
    label.append(input, dot, t('cat_' + c));
    box.append(label);
  }
}

function syncUrl(): void {
  const p = new URLSearchParams(location.search);
  p.set('year', String(state.year));
  if (lang() === 'en') p.delete('lang');
  else p.set('lang', lang());
  if (state.selected) p.set('event', state.selected.id);
  else p.delete('event');
  history.replaceState(null, '', `${location.pathname}?${p.toString()}`);
}

function renderAll(): void {
  applyStatic();
  $('notice').textContent = t('notice', { n: EVENTS.length });
  $('play').textContent = t(state.playing ? 'pause' : 'play');
  renderCats();
  renderTime();
  renderList();
  renderDetails();
  schedule();
}

function bind(): void {
  $<HTMLInputElement>('year').addEventListener('input', (ev) => {
    setPlaying(false);
    setYear(sliderToYear(Number((ev.target as HTMLInputElement).value)));
  });
  $('play').addEventListener('click', () => setPlaying(!state.playing));
  const jump = (dir: 1 | -1): void => {
    setPlaying(false);
    const all = visibleEvents(EVENTS, { year: MAX_YEAR, categories: state.categories, query: state.query });
    const e = stepEvent(all, state.selected, state.year, dir);
    if (e) {
      setYear(e.year);
      select(e);
    }
  };
  $('prev').addEventListener('click', () => jump(-1));
  $('next').addEventListener('click', () => jump(1));
  $('share').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $('count').textContent = t('copied');
    } catch {
      $('count').textContent = location.href;
    }
  });
  $<HTMLInputElement>('q').addEventListener('input', (ev) => {
    state.query = (ev.target as HTMLInputElement).value;
    renderTime();
    renderList();
    schedule();
  });
  const langSelect = $<HTMLSelectElement>('lang');
  langSelect.replaceChildren(
    ...LANGS.map((l) => {
      const o = document.createElement('option');
      o.value = l;
      o.lang = l;
      o.textContent = LANG_NAMES[l];
      return o;
    }),
  );
  langSelect.value = lang();
  langSelect.addEventListener('change', () => {
    if (!isLang(langSelect.value)) return;
    setLang(langSelect.value);
    syncUrl();
  });
  onLang(renderAll);

  let drag: { x: number; y: number; moved: boolean } | null = null;
  canvas.addEventListener('pointerdown', (ev) => {
    drag = { x: ev.clientX, y: ev.clientY, moved: false };
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.x;
    const dy = ev.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (!drag.moved) return;
    tween = null;
    state.view = dragView(state.view, dx, dy, canvas.clientWidth / 2);
    drag.x = ev.clientX;
    drag.y = ev.clientY;
    schedule();
  });
  canvas.addEventListener('pointerup', (ev) => {
    const wasClick = drag && !drag.moved;
    drag = null;
    if (!wasClick) return;
    const rect = canvas.getBoundingClientRect();
    const hit = hitTest(markers, ev.clientX - rect.left, ev.clientY - rect.top, 12);
    if (hit) select(hit.event, false);
  });
  canvas.addEventListener('keydown', (ev) => {
    const step = 10;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const m = moves[ev.key];
    if (!m) return;
    ev.preventDefault();
    tween = null;
    state.view = { lon: wrapLon(state.view.lon + m[0]), lat: clampLat(state.view.lat + m[1]) };
    schedule();
  });
  addEventListener('resize', schedule);
}

function boot(): void {
  setLang(detectLang());
  const params = new URLSearchParams(location.search);
  const y = Number(params.get('year'));
  if (params.has('year') && Number.isFinite(y)) state.year = Math.max(-10000, Math.min(MAX_YEAR, Math.round(y)));
  const id = params.get('event');
  const ev = id ? EVENTS.find((e) => e.id === id) : undefined;
  if (ev && ev.year <= state.year) {
    state.selected = ev;
    state.view = { lon: wrapLon(ev.lon), lat: clampLat(ev.lat * 0.8) };
  } else if (!params.has('year')) {
    state.selected = currentEvent(EVENTS, state.year);
  }
  $<HTMLInputElement>('year').value = String(Math.round(yearToSlider(state.year)));
  bind();
  renderAll();
  draw();

  const dlg = $<HTMLDialogElement>('onboard');
  if (!localStorage.getItem('earth-timeline:onboarded') && typeof dlg.showModal === 'function') {
    dlg.showModal();
    dlg.addEventListener('close', () => {
      try {
        localStorage.setItem('earth-timeline:onboarded', '1');
      } catch {
        // ignore blocked storage
      }
    });
  }
  document.body.dataset['ready'] = 'true';
}

boot();
