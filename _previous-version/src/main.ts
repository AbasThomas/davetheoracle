import './styles/main.css';
import { Player } from './audio/player';
import { clack, powerDown, powerUp, setNight } from './audio/foley';
import { awake } from './audio/audio';
import { bySlug, chapters, credit, latest, nextNote } from './content/site';
import type { Track } from './content/catalogue';
import { floorPanel } from './chapters/block';
import { party } from './chapters/party';
import { gate } from './chapters/gate';
import { four } from './chapters/four';
import { mirror } from './chapters/mirror';
import { dawn } from './chapters/dawn';
import { menu } from './ui/menu';
import { radio } from './ui/radio';
import { songRoom } from './ui/song';
import { wipe } from './ui/wipe';
import { $, $$, esc } from './ui/dom';
import { calm, clamp, lerp, range } from './lib/math';
import type { World, Shot } from './world/world';

const player = new Player();
let world: World | undefined, sounds = false;

// chapters
const wall = four(player);
const goTo = (id: string, then?: () => void) => wipe(() => { nav.close(); document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, id === 'window' ? 0 : $(`#${id}`).getBoundingClientRect().top + scrollY + (id === 'block' ? 2 : 0)); measure(); then?.(); });
const nav = menu((id) => goTo(id));
const room = songRoom(player, (id) => goTo('four', () => wall.watch(id)));
const open = (t: Track) => room.open(t);
const bar = radio(player, (t) => room.open(t, false));
const panel = floorPanel(open, (t) => world?.point(t));
const mirrorTick = mirror();
party(open); gate(player, open);
dawn((v) => { if (world) world.hit = v; }, () => shot.chapter === 'dawn' && shot.p < 0.8 && !room.isOpen && !nav.isOpen);

document.addEventListener('click', (e) => {
  const el = e.target as Element, p = el.closest<HTMLElement>('[data-play]'), g = el.closest<HTMLElement>('[data-go]'), v = el.closest<HTMLElement>('[data-video]'), s = el.closest<HTMLElement>('[data-song]');
  if (p) player.toggle(p.dataset.play === 'latest' ? latest : bySlug.get(p.dataset.play!));
  else if (g) { e.preventDefault(); if (g.dataset.go === 'block' && !calm.matches) scrollTo({ top: $('#block').offsetTop + 2, behavior: 'smooth' }); else goTo(g.dataset.go!); }
  else if (v) goTo('four', () => wall.watch(v.dataset.video!));
  else if (s && !(e as MouseEvent).metaKey && !(e as MouseEvent).ctrlKey) { e.preventDefault(); const t = bySlug.get(s.dataset.song!); if (t) open(t); }
});
$('#sound').onclick = (e) => { sounds = !sounds; (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(sounds)); setNight(sounds); };
document.addEventListener('visibilitychange', () => { if (sounds) setNight(!document.hidden); });
$('.skip').addEventListener('click', () => { ($('#songs') as HTMLDetailsElement).open = true; });

// where we are in the night
const secs = chapters.map((c) => $(`#${c.id}`)); let tops: number[] = [], total = 1, vh = innerHeight; let shutTop = 0, shutH = 1, mirrorH = 1;
const shot: Shot & { chapter: string } = { chapter: 'window', p: 0, hour: 22, closing: 0 };
function measure() { vh = innerHeight; tops = secs.map((s) => s.getBoundingClientRect().top + scrollY); total = document.documentElement.scrollHeight - vh; const f = $('#shut'); shutTop = f.getBoundingClientRect().top + scrollY; shutH = f.offsetHeight; mirrorH = $('#mirror-pin').offsetHeight; }
function locate() {
  const y = scrollY; let i = 0; while (i < tops.length - 1 && y + vh * 0.5 >= tops[i + 1]) i++;
  // the window hands over to the block exactly when its pin lets go
  const c = chapters[i], start = tops[i], end = i < tops.length - 1 ? tops[i + 1] : total + vh, span = Math.max(1, end - start - (c.id === 'party' ? vh * 0.5 : vh));
  shot.chapter = c.id; shot.p = c.id === 'gate' ? clamp((y - start) / vh + 0.5) : clamp((y - start) / span);
  if (c.id === 'dawn') { shot.p = clamp((y - start + vh * 0.5) / (vh * 1.6)); shot.closing = range(y, shutTop - vh * 0.1, shutTop + shutH - vh); } else shot.closing = 0;
  const min = c.id === 'dawn' ? lerp(c.from, c.to, clamp((y - start + vh * 0.5) / (total - start))) : lerp(c.from, c.to, shot.p); nav.clock(min);
  shot.hour = c.id === 'dawn' ? lerp(29.75, 30.5, clamp(shot.p * 1.25)) : c.id === 'mirror' ? 29.6 : min / 60;
  return { y, covered: y > tops[2] + 1 && y + vh < tops[6] - 1 };
}

function blockHeight(floors: number) { $('#block').style.height = `${Math.round((floors - 1) * 62 + 190)}vh`; }

const tag = $('#tag'), shutFoot = $('.shut-foot'), winFoot = $('.window-foot'), digits = $('#digits'), blockPin = $('#block .pin');
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000), time = now / 1000; last = now;
  const { y, covered } = locate(); player.tick(dt); bar.tick(); if (room.isOpen) room.tick();
  if (world && !room.isOpen) {
    world.frame(shot, dt, time, covered || nav.isOpen, player.level);
    if (shot.chapter === 'block') { const f = Math.round(world.floorAt(shot.p)); panel.show(f, world.block.floors[f]); blockPin.classList.toggle('can', world.overWindow); }
  }
  const lift = clamp((shot.p - 0.93) / 0.06); $('#floor').style.opacity = shot.chapter === 'block' ? String(1 - lift) : shot.chapter === 'window' ? '0' : '0';
  winFoot.style.opacity = String(1 - range(shot.p, 0.03, 0.12)); winFoot.style.visibility = shot.chapter === 'window' && shot.p < 0.12 ? '' : 'hidden';
  const so = shot.chapter === 'dawn' ? range(shot.closing, 0.7, 0.88) : 0; shutFoot.style.opacity = String(so); shutFoot.style.visibility = so > 0.02 ? 'visible' : 'hidden';
  if (shot.chapter === 'four') digits.style.setProperty('--elsh', (50 + 50 * Math.sin((y - tops[4]) / 160 + 1.6 + (calm.matches ? 0 : time * 0.7))).toFixed(1));
  mirrorTick(dt, (y - tops[5] + vh) / (mirrorH + vh), y + vh > tops[5] && y < tops[5] + mirrorH);
  if (player.level > 0.01 || breathing) { breathing = player.level > 0.01; const v = `'ELSH' ${(clamp(player.level * 1.25) * 100).toFixed(0)}`; $$('[data-breathe]').forEach((n) => (n.style.fontVariationSettings = v)); }
}
let breathing = false;

function start(W: typeof World) {
  try { world = new W($<HTMLCanvasElement>('#world')); } catch { document.documentElement.classList.add('no-gl'); return; }
  const w = world; blockHeight(w.block.floors.length); measure();
  w.louvre.onClack = (v) => { if (sounds && awake()) clack(v); };
  w.onPower = (on) => { if (sounds) (on ? powerUp : powerDown)(); if (on && shot.chapter === 'block') { const n = $('#nepa'); n.classList.remove('go'); void n.offsetWidth; n.classList.add('go'); } };
  let next = false;
  w.onHover = (t) => { next = false; panel.mark(t); tag.hidden = !t; if (t) tag.innerHTML = `<b>${esc(t.title)}</b>${esc(credit(t))}`; };
  w.onPick = (t, isNext) => { if (t) open(t); else if (isNext) { next = true; tag.hidden = false; tag.innerHTML = `<b>Not yet</b>${esc(nextNote)}`; setTimeout(() => { if (next) tag.hidden = true; }, 7000); } };
  blockPin.addEventListener('click', (e) => { if (!(e.target as Element).closest('.floor')) w.clickAt(e.clientX, e.clientY); });
  addEventListener('pointermove', (e) => { const x = e.clientX + 18, right = x + 270 > innerWidth; tag.style.transform = `translate(${right ? innerWidth - 274 : x}px, ${Math.min(e.clientY + 18, innerHeight - 130)}px)`; }, { passive: true });
  player.on(() => w.setPlaying(player.state === 'playing' ? player.track : undefined));
}

let rs = 0;
addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { if (world) { world.resize(); blockHeight(world.block.floors.length); panel.reset(); } measure(); }); });
new ResizeObserver(() => measure()).observe(document.body);

void Promise.all([import('./world/world'), document.fonts.load('100px Danfo')]).then(([m]) => {
  start(m.World); requestAnimationFrame(frame);
  const deep = location.hash.match(/^#\/song\/([\w-]+)/)?.[1], t = deep && bySlug.get(deep); if (t) room.open(t, false);
  (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1200)))(() => void player.warm());
});
