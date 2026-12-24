import { View } from './view.js';
import { Orbit, LAST, tier } from './orbit.js';
import { fork, middle, LANDED } from './landing.js';

const $ = id => document.getElementById(id), stage = $('stage'), hold = $('hold'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const size = tier();
const WORDS = { live: 'You get one second up here.', still: 'Take your time.', ride: 'Now land it.' };
// parts of the bike, % of the picture, at orbit frames 0, 19, 38, 57, 76, 95
const PARTS = [
  [[64, 42], [57.7, 40], [47.6, 46], [41.2, 49.5], [40.4, 49.5], [41, 47]],
  [[70.7, 52], [66.4, 52], [59.2, 55.5], [53, 56.4], [49.8, 59], [49.6, 59]],
  [[81, 52], [80.8, 53.5], [78.7, 54], [74.4, 56.7], [70.2, 59], [67, 60.7]]];
const MIDDLE = [68, 64.5, 58, 53.5, 51, 50.5];
const along = (list, f) => { const k = f / 19, i = Math.min(4, Math.floor(k)), t = k - i, a = list[i], b = list[i + 1]; return Array.isArray(a) ? a.map((v, n) => v + (b[n] - v) * t) : a + (b - a) * t; };

let view; try { view = new View($('view')); } catch { document.documentElement.classList.add('flat'); document.body.style.background = '#17408f url(img/still.webp) 60% 50% / cover'; }
if (calm) document.documentElement.classList.add('flat'); // no scroll story: the scenes simply follow each other
const orbit = new Orbit(`img/orbit/${size}`), JOIN = 47, join = new Orbit(`img/join/${size}`, JOIN), down = new Orbit(`img/land/${size}`, LANDED);
const film = name => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); return v; };
const launch = film('launch'), pass = film('pass');
// each film is loaded whole, so it can always jump back to the start
const load = async (v, name) => { const r = await fetch(`media/${name}${size === 'l' ? '' : '-' + size}.mp4`); if (!r.ok) throw new Error(name); v.src = URL.createObjectURL(await r.blob()); };
let empty = null, broken = false; { const i = new Image(); i.src = 'img/empty.webp'; i.decode().then(() => { empty = i; }).catch(() => {}); }

let mode = 'wait', since = performance.now(), pos = 0, goal = 0, swing = true, intro = true, introEnd = Infinity;
let pressed = false, latched = false, moved = 0, downAt = 0, lastX = 0, leanX = 0, leanY = 0, clock = 0, flow = 0, amount = 0, dir = 1, last = since, fade = 1, front = 0;
// The scroll story, in screens from the top: the bike turns side on, comes down, lands; evening, the shop, the next sunrise.
const TURN = .8, REACH = 1.5, LAND = 3.1, jump = $('jump'), flat = calm || !view, cap = $('cap'), shop = document.querySelector('.shop'), morning = document.querySelector('.morning'), dusk = document.querySelector('.dusk');
const scrolled = () => flat ? 0 : Math.max(0, -jump.getBoundingClientRect().top / stage.clientHeight);
const ramp = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let at = scrolled(), from = 0, shownAt = -1;
const CAPS = [[REACH, '', ''], [1.66, 'Three feet to go.', ''], [1.86, 'One foot to go.', ''], [2.04, 'Inches.', ''], [2.3, 'Both wheels down.', ''], [2.8, '', 'of the fork\u2019s 12.2.'], [9, 'Landed.', 'The rest of the travel is for the landing you get wrong.']];
function scenes() {
  if (flat || at === shownAt) return; shownAt = at;
  stage.style.setProperty('--land', ramp(at, .1, 1));
  const night = ramp(at, 3.3, 3.8), dawn = ramp(at, 4.7, 5.4);
  const show = (el, k, text, lift) => { el.style.visibility = k > .02 ? 'visible' : 'hidden'; el.style.opacity = k; el.lastElementChild.style.opacity = text; el.lastElementChild.style.visibility = text > .3 ? 'visible' : 'hidden'; el.firstElementChild.style.scale = 1 + (1 - lift) * .06; };
  dusk.style.opacity = ramp(at, 3.02, 3.5) * .8;
  show(shop, night, ramp(at, 3.6, 3.85) * (1 - ramp(at, 4.65, 4.95)), ramp(at, 3.3, 4.8)); show(morning, dawn, ramp(at, 5.1, 5.4), ramp(at, 4.7, 5.8));
  const p = (at - REACH) / (LAND - REACH), c = CAPS.find(c => at < c[0]), used = c[2].startsWith('of') ? fork(p).toFixed(1) + ' in used' : c[1];
  if (cap.firstElementChild.textContent !== used) cap.firstElementChild.textContent = used;
  if (cap.lastElementChild.textContent !== c[2]) cap.lastElementChild.textContent = c[2];
  cap.style.opacity = c[2] || c[1] ? 1 - ramp(at, 3.1, 3.3) : 0;
  document.querySelector('.deck').style.opacity = $('say').style.opacity = 1 - ramp(at, 3.05, 3.3);
  document.querySelector('.deck').style.visibility = at > 3.3 ? 'hidden' : '';
}
const wants = () => pressed || latched || intro;

function go(next) {
  const back = mode === 'ride'; mode = next; since = performance.now();
  const still = next === 'still', state = still || next === 'ride' ? next : 'live'; stage.dataset.state = state;
  if ($('say').textContent !== WORDS[state] && state !== 'ride') $('say').textContent = WORDS[state];
  document.querySelector('.do').inert = next === 'ride';
  if (next === 'ride') { launch.pause(); pass.pause(); pressed = latched = false; stage.classList.remove('down'); return; }
  if (next === 'launch') { launch.currentTime = 0; launch.play().catch(stuck); turnPage(); }
  if (next === 'still' && back) { intro = true; swing = false; goal = pos; introEnd = since + 4000; }
  else if (next === 'still') { goal = pos = 0; swing = !calm; introEnd = intro ? since + 6200 : Infinity; turnPage(); }
  if (next === 'pass') { pass.playbackRate = .4; pass.play().catch(stuck); turnPage(); }
  label();
}
const stuck = e => { if (e.name === 'NotAllowedError') { intro = false; latched = true; go('still'); } }; // autoplay refused: show the frozen bike
const turnPage = () => { front = 1 - front; fade = 0; view?.held.fill(null, front, front + 1); };
function label() {
  const t = mode === 'still' ? (pressed ? 'Let go' : latched ? 'Let it go' : 'Hold to stop time') : wants() && !intro ? 'Wait for it' : 'Hold to stop time';
  if (hold.textContent !== t) hold.textContent = t;
  $('tip').textContent = mode === 'still' ? 'Move sideways to walk round it' : 'Or hold the space bar';
}

// hold = time stands still, let go = it runs. A short tap keeps it stopped until the next tap.
function press() { if (pressed || mode === 'ride') return; pressed = true; moved = 0; downAt = performance.now(); stage.classList.add('down'); label(); }
function lift(e) {
  if (!pressed) return; pressed = false; stage.classList.remove('down');
  const tap = performance.now() - downAt < 260 && moved < 8 && e?.type !== 'pointercancel' && e?.type !== 'blur';
  if (latched) { if (moved < 8) latched = false; } else if (tap) latched = true;
  intro = false; label();
}
const look = dx => { if (mode !== 'still' || Math.abs(dx) < .5) return; swing = false; goal = Math.max(0, Math.min(LAST, goal - dx / Math.min(innerWidth, 1300) * 130)); if (intro) introEnd = Math.max(introEnd, performance.now() + 3500); };
stage.addEventListener('pointerdown', e => { if (e.button || mode === 'ride' || e.target.closest('a')) return; stage.setPointerCapture(e.pointerId); lastX = e.clientX; press(); });
stage.addEventListener('pointermove', e => {
  const dx = lastX ? e.clientX - lastX : 0; lastX = e.clientX; moved += Math.abs(dx); look(dx);
  leanX = (e.clientX / innerWidth - .5) * .1; leanY = (e.clientY / innerHeight - .5) * .16;
});
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, lift);
stage.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', lift);
addEventListener('keydown', e => {
  if (!seen || mode === 'ride' || e.target.closest?.('a, #sound')) return;
  if (e.code === 'Space' || (e.code === 'Enter' && e.target === hold)) { e.preventDefault(); if (!e.repeat) press(); }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') look(e.code === 'ArrowLeft' ? -70 : 70);
});
addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') { if (!pressed) return; e.preventDefault(); lift(e); } });
$('sound').onclick = () => { const on = launch.muted; launch.muted = pass.muted = !on; $('sound').setAttribute('aria-pressed', on); };

function lines() {
  if (mode !== 'still') return;
  document.querySelectorAll('#specs > div').forEach((el, i) => {
    const r = el.getBoundingClientRect(), [px, py] = along(PARTS[i], pos), [x, y] = view.toScreen(px / 100, py / 100), sx = r.left + 1, sy = r.top - 8;
    $('lines').children[i].setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}V${(sy - 14).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0`);
  });
}

let seen = true; new IntersectionObserver(([e]) => { if (seen === e.isIntersecting) return; seen = e.isIntersecting; if (!seen) { lift({ type: 'blur' }); launch.pause(); pass.pause(); } else { if (mode === 'launch') launch.play().catch(stuck); if (mode === 'pass') pass.play().catch(stuck); } }, { threshold: .12 }).observe(stage);

function frame(now) {
  if (!seen) { last = now; requestAnimationFrame(frame); return; }
  const dt = Math.min(.05, (now - last) / 1000); last = now; const age = (now - since) / 1000;
  const to = scrolled(); at += (to - at) * (1 - Math.exp(-dt * 11)); if (Math.abs(to - at) < .001) at = to; scenes();
  if (at > .03 && mode !== 'ride' && orbit.pics.size) { from = mode === 'still' ? pos : 0; if (mode !== 'still') { pos = 0; turnPage(); } go('ride'); }
  if (mode === 'ride' && at <= .03) { pos = from; go('still'); }
  if (mode === 'ride') {
    const old = pos; pos = from + (LAST - from) * ramp(at, .03, TURN); dir = pos >= old ? 1 : -1; const word = at > TURN * .75 ? WORDS.ride : WORDS.still; if ($('say').textContent !== word) $('say').textContent = word;
    $('say').classList.toggle('landing', at > TURN * .75);
  } else $('say').classList.remove('landing');
  if (mode === 'wait') { if (calm || broken) { if (orbit.pics.size) { intro = false; latched = true; go('still'); } } else if (launch.readyState > 3) go('launch'); }
  if (mode === 'launch') {
    const left = launch.duration - launch.currentTime;
    if (left >= 0) launch.playbackRate = wants() ? Math.max(.3, Math.min(intro ? 1 : 1.9, left * 3.2)) : 1;
    if (launch.ended && orbit.pics.size) go(wants() || pass.readyState < 3 ? 'still' : 'pass');
  } else if (mode === 'still') {
    if (swing) goal = 44 * (1 - Math.pow(1 - Math.min(1, age / 3.4), 3));
    if (intro && now > introEnd) { intro = false; label(); }
    const out = !wants() && !broken && pass.readyState > 2; if (out) goal = 0;
    const old = pos; pos += (goal - pos) * (1 - Math.exp(-dt * (out ? 13 : 8))); if (Math.abs(goal - pos) < .05) pos = goal;
    if (pos !== old) dir = pos > old ? 1 : -1;
    if (out && pos < .6) { pos = 0; go('pass'); }
  } else if (mode === 'pass') {
    pass.playbackRate = pressed || latched ? 2.6 : Math.min(1.1, .4 + age * 2.6);
    if (pass.ended) go('rest');
  } else if (mode === 'rest' && (wants() || age > .9)) go('launch');
  if (mode !== 'pass' && pass.currentTime > 0 && mode !== 'rest' && fade >= 1) { pass.pause(); pass.currentTime = 0; }

  if (mode === 'ride' && at > TURN + .3) orbit.trim(LAST, 6); else orbit.want(pos, dir);
  if (mode !== 'ride' || at < TURN * .5 || at > REACH + .3) join.trim(at > REACH ? JOIN : 0, 4);
  if (mode !== 'ride' || at > 4) down.trim(at > 4 ? LANDED : 0, 4);
  const f = mode === 'launch' ? Math.max(0, launch.currentTime - .35) / 1.6 : mode === 'still' ? 1 : mode === 'ride' ? 1 - ramp(at, TURN * .5, TURN + .25) : mode === 'pass' ? 1 - pass.currentTime / 1.5 : 0;
  amount = Math.max(0, Math.min(1, f)) * .9;
  flow += ((mode === 'still' || mode === 'ride' ? 0 : mode === 'launch' ? launch.playbackRate : 1.2) - flow) * (1 - Math.exp(-dt * 12)); clock += dt * flow;
  const hangs = mode === 'still' || mode === 'ride';
  if (view && !(mode === 'ride' && at > 3.85)) {
    const j = (at - TURN) / (REACH - TURN), p = Math.max(0, Math.min(1, (at - REACH) / (LAND - REACH))), falls = mode === 'ride' && j > 0;
    view.place(falls ? .505 - .02 * Math.min(1, j) : along(MIDDLE, hangs ? pos : 0) / 100); view.follow(middle(p), mode === 'ride' ? ramp(at, TURN * .3, REACH) : 0);
    let source = null, key = null;
    if (falls) {
      const reel = j < 1 && join.blobs.length ? join : down, n = reel === join ? j * JOIN : p * LANDED; reel.want(n, dir = to >= at ? 1 : -1); if (j > .6) down.want(p * LANDED, 1);
      const i = reel.near(n); if (i >= 0) { source = reel.pics.get(i); key = (reel === join ? 'j' : 'd') + i; }
    } else if (hangs) { if (mode === 'ride' && at > TURN * .5) join.want(0, 1); const i = orbit.near(pos); if (i >= 0) { source = orbit.pics.get(i); key = 'o' + i; } }
    else { const v = mode === 'launch' || mode === 'wait' ? launch : pass; if (mode === 'wait') { if (empty) { source = empty; key = 'e'; } } else if (v.readyState > 1) { source = v; key = v === launch ? 'l' + v.currentTime : 'p' + v.currentTime; } }
    if (source) { try { view.put(front, source, key); } catch { /* frame not ready */ } fade = Math.min(1, fade + dt / .11); }
    view.draw({ mix: front ? fade : 1 - fade, turn: pos / LAST * 1.2, clock, amount, lean: [leanX, leanY] });
    lines();
  }
  requestAnimationFrame(frame);
}
let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => view?.resize(), 60); });
// the jump first, then everything the frozen moment needs
load(launch, 'launch').catch(() => { broken = true; }).then(() => { const o = orbit.load(); return load(pass, 'pass').finally(() => { if (!flat) o.then(() => join.load()).then(() => down.load()); }); }).catch(() => { broken = true; });
requestAnimationFrame(frame);
window.__hf = { get mode() { return mode; }, get pos() { return pos; }, orbit, launch, pass, view };
