import { PLACES, LIVES } from './data.js';
import { createWorld } from './scene.js';
import * as sound from './sound.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
// Videos can only be embedded on a normal website; inside a claude.ai preview they open on YouTube instead.
const EMBED = location.protocol.startsWith('http') && !window.claude && !/claude/.test(location.hostname + document.referrer);
const slug = p => p.city.toLowerCase().replace(/[^a-z]+/g, '-');
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const LAST = 75 * 6e4; // a stream counts as live for this long
const when = (d, o) => new Intl.DateTimeFormat('en-GB', o).format(d);
const upcoming = () => LIVES.map(l => ({ ...l, t: +new Date(l.at) })).filter(l => l.t + LAST > Date.now()).sort((a, b) => a.t - b.t);
const live = l => Date.now() >= l.t;

const N = PLACES.length, ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
// p is the height of the climb: 0 is the road, 1 the first organ, 2 the second...
let idle = 1, dir = 1; const NEAR = .14; // the hand on the wheel, and how close to a floor it gets help
let world, here = -1, goal = 0, pos = 0, vel = 0, way = 0, on = false, filming = false;

/* ---------- words ---------- */
function play(link, label, cls) {
  if (EMBED && link.yt) { const b = el('button', label, cls); b.onclick = () => film(link); return b; }
  const a = el('a', label, cls); a.href = link.yt ? 'https://www.youtube.com/watch?v=' + link.yt : link.url; a.target = '_blank'; a.rel = 'noopener'; a.onclick = () => { if (on) toggle(false); }; return a;
}
function caption() {
  if (here < 0) return; const p = PLACES[here], up = upcoming(), now = up.find(l => l.place === here && live(l));
  $('name').textContent = p.name;
  $('city').textContent = `${p.city}, ${when(new Date(), { hour: '2-digit', minute: '2-digit', timeZone: p.zone })} there`;
  $('organ').textContent = p.always ? 'John Cage, As Slow as Possible. One chord since August 2026, the next change in October 2027, the last note in 2640.' : p.organ;
  const act = $('act'); act.replaceChildren();
  if (now) act.append(play(now, 'Watch live now', 'go'));
  else if (p.replay) act.append(play(p.replay, 'Watch a concert', 'go'));
  else if (p.watch) act.append(play({ url: p.watch }, 'Go to its streams', 'go'));
  if (p.replay && !now) act.append(el('span', p.replay.title));
  if (p.always) act.append(el('span', 'Playing now, and tonight, and in a hundred years.'));
  // the next stream: this organ's own if it has one, otherwise the next anywhere
  const n = up.find(l => l.place === here) || up[0], box = $('nextT'); box.replaceChildren();
  if (n) { const own = n.place === here; box.append(live(n) ? 'Live now' : own ? 'Next live here' : 'Next live', el('b', when(n.t, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + when(n.t, { hour: '2-digit', minute: '2-digit' })), ...(own ? [] : [el('span', PLACES[n.place].city)]), el('span', n.by)); }
  else box.append('No stream announced yet');
  [...$('floors').children].forEach((b, i) => { b.setAttribute('aria-current', i === here); b.classList.toggle('live', up.some(l => l.place === i && live(l))); });
}
function calendar() {
  $('zone').textContent = `In your own time (${zone.replace(/_/g, ' ')})`;
  $('rows').replaceChildren(...upcoming().map(l => {
    const li = el('li'), t = el('time', when(l.t, { day: 'numeric' })), d = el('div'), p = PLACES[l.place]; t.dateTime = l.at; t.append(el('small', when(l.t, { month: 'short', year: 'numeric' })));
    d.append(el('strong', l.title), el('p', l.by), el('p', `${p.name}, ${p.city}`), el('p', live(l) ? 'Live now' : when(l.t, { weekday: 'long', hour: '2-digit', minute: '2-digit' })), play(l, live(l) ? 'Watch now' : 'Open the stream')); li.append(t, d); return li;
  }));
  $('list').showModal();
}
function film(v) {
  const f = el('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v.yt}?autoplay=1&rel=0`; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = v.title;
  $('frame').replaceChildren(f); const a = el('a', 'Open on YouTube'); a.href = 'https://www.youtube.com/watch?v=' + v.yt; a.target = '_blank'; a.rel = 'noopener';
  $('filmT').replaceChildren(`${v.title}. ${v.when || v.by}. `, a); filming = true; sound.volume(0); $('film').showModal();
}
$('film').addEventListener('close', () => { $('frame').replaceChildren(); filming = false; if (on) sound.volume(1); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.dataset.close !== undefined) d.close(); });

/* ---------- climbing ---------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), show = v => { for (const id of ['place', 'next']) $(id).inert = !v; };
function climb(d) { // d in floors; the first gesture decides which way is up, so both habits work
  if (!d) return; if (!way) { if (goal > .02) way = 1; else way = Math.sign(d); }
  d *= way; dir = Math.sign(d); idle = 0;
  const left = dir > 0 ? Math.ceil(goal) - goal : goal - Math.floor(goal); // the last steps before a floor are a little shorter
  goal = clamp(goal + d * (left > 0 && left < NEAR ? .55 + .45 * left / NEAR : 1), 0, N);
}
function settle(dt) { // the climb is free; only a walker about to touch a floor is placed exactly on it, and never pulled back
  idle += dt; if (idle < .09 || touch?.moved) return;
  const r = Math.round(goal); if (Math.abs(goal - r) < NEAR && (r - pos) * dir > Math.max(.002, Math.abs(vel) * .22)) goal = r; // .22: room enough to brake softly
}
function goTo(floor) { goal = clamp(floor, 0, N); }
function arrive(i) {
  if (i === here) return; release(); here = i; history.replaceState(null, '', i < 0 ? location.pathname + location.search : '#' + slug(PLACES[i])); if (i >= 0) { music.hush = 0; caption(); }
  if (i === 0 && !arrive.seen) { arrive.seen = 1; setTimeout(() => { $('hint').classList.add('on'); setTimeout(() => $('hint').classList.remove('on'), 5000); }, 2600); }
}
function move(dt) {
  settle(dt);
  // the view follows the hand and slows to a stop where you leave it: no pull back, no overshoot
  if (calm) { pos = goal; vel = 0; } else {
    const soft = .42, top = goal < 1.05 && pos < 1 ? .34 : .8 + Math.abs(goal - pos) * .35, w = 2 / soft, x = w * dt, k = 1 / (1 + x + .48 * x * x + .235 * x * x * x);
    const gap = clamp(pos - goal, -top * soft, top * soft), aim = pos - gap, t = (vel + w * gap) * dt; vel = (vel - w * t) * k; let to = aim + (gap + t) * k;
    if ((goal > pos) === (to > goal)) { to = goal; vel = 0; } pos = to;
  }
  const S = world.S, f = pos - 1, n = Math.round(f), near = Math.abs(f - n) < .3 && pos > .8; S.p = pos; S.vel = vel * 64;
  document.body.classList.toggle('day', pos < .44); $('home').inert = pos > .05; $('floors').inert = pos < .8;
  if (near) arrive(clamp(n, 0, N - 1)); else if (pos < .5) { arrive(-1); } show(near && Math.abs(vel) < .9); S.foot = near ? 1 : 0; if (near && here >= 0 && PLACES[here].always) drone(true);
  [...$('floors').children].forEach((b, i) => b.setAttribute('aria-current', i === n && pos > .8));
}

/* ---------- music ---------- */
const music = { beat: 0, i: 0, hush: 0, ends: [] }, CAGE = [60, 61, 62, 63, 64, 69, 70, 76]; // the eight notes held in Halberstadt; the two lowest are 16-foot pipes
const pipeFor = (o, m) => o.front[Math.max(0, Math.min(o.front.length - 1, Math.round((m - 36) / 45 * (o.front.length - 1))))];
function light(j, v) { const o = world.organs[here]; o.target[j] = v; }
function release() { if (here < 0 && !world) return; sound.noteOff('hand'); drone(false); music.ends = []; for (const o of world?.organs || []) o.target.fill(0); hand = -1; }
let droning = false;
function drone(yes) { if (yes === droning) return; droning = yes; CAGE.forEach((m, i) => { if (yes) { if (on) sound.noteOn('c' + i, i < 2 ? m - 12 : m, .5); world?.organs[7].target.fill(.62); } else sound.noteOff('c' + i); }); }
function score(dt) {
  if (!world || here < 0 || PLACES[here].always || music.hush || filming) return;
  const c = sound.chorale, spb = 60 / c.bpm; music.beat += dt / spb; const o = world.organs[here];
  if (music.beat > c.beats + 8) music.beat = -1;
  if (music.last === undefined || music.beat < music.last) music.i = c.notes.findIndex(n => n[0] >= music.beat); music.last = music.beat;
  while (music.i >= 0 && music.i < c.notes.length && c.notes[music.i][0] <= music.beat) {
    const [s, d, m, voice] = c.notes[music.i++]; if (music.beat - s > .5) continue; const j = pipeFor(o, m); light(j, voice ? .7 : 1); music.ends.push([s + d * .94, j]);
    if (on) { sound.noteOn('n' + m + voice, m, voice ? .62 : 1, d * spb * .96); if (voice === 3) sound.noteOn('p' + m, m - 12, .6, d * spb * .96); }
  }
  music.ends = music.ends.filter(([e, j]) => { if (music.beat >= e && !(hand === j)) { if (!music.ends.some(x => x[1] === j && x[0] > music.beat)) light(j, 0); return false; } return true; });
}
function toggle(v) { on = v; if (v) { sound.start(); sound.volume(filming ? 0 : 1); if (droning) { droning = false; drone(true); } } else sound.volume(0, .6); $('snd').textContent = v ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', v); }

/* ---------- hands ---------- */
let hand = -1, touch = null; const SCALE = [0, 2, 3, 5, 7, 8, 10]; // B minor, the key of the chorale, so a touched pipe always fits
function press(e) {
  if (here < 0 || Math.abs(vel) > .15) return; const j = world.pick(here, e.clientX, e.clientY); if (j === hand) return;
  if (hand >= 0) { light(hand, PLACES[here].always ? .62 : 0); sound.noteOff('hand'); } hand = j; if (j < 0) return;
  const o = world.organs[here], n = o.front.length, r = o.front.indexOf(j), k = Math.round(r / (n - 1) * 24); light(j, 1);
  if (!sound.ready()) toggle(true); if (on) sound.noteOn('hand', PLACES[here].always ? CAGE[r] : 47 + 12 * Math.floor(k / 7) + SCALE[k % 7], 1.1); $('hint').classList.remove('on');
}
const lift = () => { if (hand >= 0 && world && here >= 0) { light(hand, PLACES[here].always ? .62 : 0); sound.noteOff('hand'); } hand = -1; };
$('gl').addEventListener('pointerdown', e => { touch = { x: e.clientX, y: e.clientY, down: true }; if (e.pointerType !== 'touch') press(e); });
addEventListener('pointermove', e => {
  if (!world) return; if (e.pointerType !== 'touch') { world.S.px = e.clientX / innerWidth * 2 - 1; world.S.py = 1 - e.clientY / innerHeight * 2; }
  if (touch?.down) { if (e.pointerType === 'touch') { climb((e.clientY - touch.y) / innerHeight * (goal < 1 ? 1.1 : 1.5)); touch.y = e.clientY; touch.moved = (touch.moved || 0) + 1; } else press(e); }
  else if (e.target === $('gl')) $('gl').style.cursor = here >= 0 && Math.abs(vel) < .1 && world.pick(here, e.clientX, e.clientY) >= 0 ? 'pointer' : '';
});
addEventListener('pointerup', e => { if (touch && e.pointerType === 'touch' && !(touch.moved > 3)) { press(e); setTimeout(lift, 700); } else lift(); touch = null; });
addEventListener('pointercancel', () => { touch = null; lift(); });
addEventListener('wheel', e => { if (document.querySelector('dialog[open]')) return; const px = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1); climb(-clamp(px, -160, 160) / (goal < 1 ? 1700 : 900)); }, { passive: true });
addEventListener('keydown', e => { if (document.querySelector('dialog[open]')) return; const d = { ArrowUp: 1, PageUp: 1, ArrowRight: 1, ' ': 1, ArrowDown: -1, PageDown: -1, ArrowLeft: -1 }[e.key]; if (d && !(e.key === ' ' && e.target.closest('button,a'))) goTo(d > 0 ? Math.floor(goal + 1.01) : Math.ceil(goal - 1.01)); if (e.key === 'Home') goTo(0); if (e.key === 'End') goTo(N); });
$('begin').onclick = () => { way ||= 1; if (!on) toggle(true); goTo(1); }; $('cal').onclick = calendar; $('snd').onclick = () => toggle(!on);
PLACES.forEach((p, i) => { const b = el('button', ROMAN[i], 'fl'); b.append(el('span', p.city)); b.setAttribute('aria-label', `${p.name}, ${p.city}`); b.onclick = () => goTo(i + 1); $('floors').append(b); });
setInterval(() => { if (here >= 0 && !$('act').contains(document.activeElement)) caption(); }, 30000);

/* ---------- sharpness ---------- */
// Lowers the resolution only when the scene itself is slow and doing so helps, and gives it back once there is room.
function keeper(set) {
  let q = 1, top = 1, was = 0, stuck = false, good = 0, rest = 0, last = 0, raised = false, a = [];
  const go = v => { q = v; a = []; rest = .5; set(q); };
  return {
    pause() { a = []; good = 0; rest = 2; }, get q() { return q; },
    frame(raw) {
      if (rest > 0) { rest -= Math.min(raw, 100) / 1000; return; }
      if (raw > 400) return this.pause(); a.push(raw); if (a.length < 60) return;
      const ms = a.sort((x, y) => x - y)[30]; a = [];
      if (was) { const help = ms < was * .93; was = 0; if (!help) { stuck = true; return go(last); } } // something else is slow: a blurrier picture would not help
      if (ms > 25 && !stuck && q > .6) { good = 0; was = ms; last = q; if (raised) top = q * .82; raised = false; go(Math.max(.55, q * .82)); }
      else if (ms < 18.5 && q < top) { if (++good === 5) { good = 0; raised = true; go(Math.min(top, q / .82)); } } else good = 0;
    },
  };
}

/* ---------- start ---------- */
const at = PLACES.findIndex(p => '#' + slug(p) === location.hash);
try { await Promise.race([document.fonts.load('100px "Manufacturing Consent"', 'Ancilla Domini'), new Promise(r => setTimeout(r, 2500))]); world = createWorld($('gl'), N); } catch (e) { console.error(e); document.body.classList.add('nogl'); document.body.classList.remove('day'); arrive(0); show(true); $('floors').inert = false; [...$('floors').children].forEach((b, i) => { b.onclick = () => arrive(i); }); }
document.body.classList.remove('wait');
if (world) {
  const S = world.S; if (at >= 0) { goal = pos = at + 1; way = 1; }
  const cap = () => { const d = Math.min(devicePixelRatio || 1, 2); return Math.min(1, Math.sqrt(2.6e6 / (innerWidth * innerHeight * d * d))); }; let dirty = true; const keep = keeper(q => { world.resize(cap() * q); }); world.resize(cap()); addEventListener('resize', () => { world.resize(cap() * keep.q); dirty = true; });
  let T = 0, prev = 0; const step = dt => { T += dt; S.title = calm ? 1 : clamp((T - .5) / 2.6, 0, 1); move(dt); score(dt); world.frame(T, dt); };
  const loop = now => {
    requestAnimationFrame(loop); const raw = now - prev; prev = now; if (document.hidden) return keep.pause();
    if (filming) { keep.pause(); if (!dirty) return; } dirty = false; // the picture holds still behind a concert and leaves the machine to the video
    step(Math.min(.1, raw / 1000)); if (T > 2) keep.frame(raw);
  };
  if (window.VC_TEST) { window.VC = { step, goTo, climb, S, world, keeper, state: () => ({ here, goal, pos: +pos.toFixed(3), way, on, beat: +music.beat.toFixed(1) }) }; step(.016); } else requestAnimationFrame(loop);
}
