import { BIKES } from './data.js';
// The sky is a graph in feet. Height is measured from the lip of the ramp; the ground lies 19 ft below it.
const $ = id => document.getElementById(id), sky = $('sky'), G = 32.2, DROP = 19, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const els = Object.fromEntries(BIKES.map(b => [b.id, $(b.id)])), svg = $('arcs'), ctx = $('dirt').getContext('2d');
const NS = 'http://www.w3.org/2000/svg', path = c => { const p = document.createElementNS(NS, 'path'); if (c) p.setAttribute('class', c); svg.append(p); return p; };
const arcs = BIKES.map(() => path()), mine = path('mine');
const NEAR = 1.45; // how much the bike grows as it comes to you
let W, H, lipX, lipY, perX, perY, size, state = 'all', jump = null, chosen = null, raf = 0;

function measure() {
  W = sky.clientWidth; H = sky.clientHeight; const tall = W < 821 || W < H, w = Math.max(W, H * 16 / 9), h = w * 9 / 16, im = $('desert').style;
  lipY = H * (tall ? .6 : .7); lipX = W * .955;
  im.width = w + 'px'; im.height = h + 'px'; im.left = (W - w) + 'px'; im.top = Math.max(H - h, lipY - h * .705) + 'px'; if (lipY - h * .705 < 0) im.top = (lipY - h * .705) + 'px';
  perX = (lipX - W * (tall ? .3 : .215)) / 100; perY = (lipY - H * (tall ? .21 : H < 560 ? .33 : .2)) / 45;
  size = tall ? Math.min(W * .39, H * .21) : Math.min(W * .19, H * .35);
  const d = Math.min(devicePixelRatio || 1, 2), c = $('dirt'); c.width = W * d; c.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  BIKES.forEach((b, i) => arcs[i].setAttribute('d', curve(b)));
  if (jump) mine.setAttribute('d', curve(jump));
  if (state === 'all') BIKES.forEach(b => put(b.id, X(b), Y(b), 0)); else if (chosen && jump) put(chosen.id, X(jump), Y(jump), 0, state === 'one' ? NEAR : 1);
}
const X = j => lipX - j.dx * perX, Y = j => lipY - j.up * perY; // top of the arc on screen
const yAt = (j, x) => { const k = (x - X(j)) / (lipX - X(j)); return Y(j) + (lipY - Y(j)) * k * k; };
function curve(j) {
  const x0 = lipX, x1 = X(j) - (lipX - X(j)) * Math.sqrt((j.up + DROP) / j.up), xc = (x0 + x1) / 2, slope = 2 * (lipY - Y(j)) / (lipX - X(j));
  return `M${x0} ${lipY}Q${xc} ${lipY + slope * (xc - x0)} ${x1} ${yAt(j, x1)}`;
}
function put(id, x, y, deg, k = 1) { const e = els[id]; if (k > 1) { x = Math.min(Math.max(size * k * .5 + 8, x), x > W - 8 ? x : W - size * k * .5 - 8); y = Math.max(size * k * .33 + 64, y); } e.style.width = size + 'px'; e.style.transform = `translate(${x - size / 2}px, ${y - size * .32}px) rotate(${deg}deg) scale(${k})`; }
function sums(j) {
  const up = Math.sqrt(2 * j.up / G), down = Math.sqrt(2 * (j.up + DROP) / G), vx = j.dx / up, vy = G * up;
  return { mph: Math.round(Math.hypot(vx, vy) * .6818), far: Math.round(vx * (up + down)), air: (up + down).toFixed(1) };
}
const fit = j => { const { far } = sums(j); return BIKES.find(b => j.up <= b.up + .5 && far <= b.far); };

function set(s) { state = s; sky.dataset.state = s; }
function show(id, ghost) { BIKES.forEach(b => { const e = els[b.id]; e.classList.toggle('off', id !== 'all' && b.id !== id); e.classList.toggle('quiet', id !== 'all'); e.classList.toggle('ghost', !!ghost && b.id === id); e.tabIndex = id === 'all' ? 0 : -1; }); }
function read(j) {
  const s = sums(j), b = fit(j); $('up').textContent = Math.round(j.up);
  $('more').textContent = `${s.far} ft long, ${s.mph} mph off the ramp, ${s.air} seconds in the air. ${b ? b.name + '.' : 'No bike here is built for that.'}`;
  return b;
}
function all() { cancelAnimationFrame(raf); jump = chosen = null; bits = []; ctx.clearRect(0, 0, W, H); set('all'); show('all'); BIKES.forEach(b => put(b.id, X(b), Y(b), 0)); history.replaceState(null, '', location.pathname); }

function drag(x, y) {
  jump = { up: Math.max(2, (lipY - Math.max(H * .1, y)) / perY), dx: Math.max(9, (lipX - Math.max(size * .3, x)) / perX) };
  jump.up = Math.max(jump.up, jump.dx * .3); // a ramp cannot throw a bike far without throwing it up
  if (state !== 'drag') { cancelAnimationFrame(raf); bits = []; ctx.clearRect(0, 0, W, H); set('drag'); }
  chosen = read(jump); const b = chosen || BIKES[3]; show(b.id, !chosen); put(b.id, X(jump), Y(jump), 0); mine.setAttribute('d', curve(jump));
}

// dirt thrown up by the back wheel; it stops in the air when the bike does
let bits = [];
const rnd = (a, b) => a + Math.random() * (b - a);
// a few stones drawn once, lit from the upper right like the photographs
const stones = Array.from({ length: 9 }, () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), n = 9, edge = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + rnd(-.2, .2), q = rnd(20, 30); return [32 + Math.cos(a) * q, 32 + Math.sin(a) * q * .84]; });
  g.beginPath(); edge.forEach(p => g.lineTo(...p)); g.closePath(); g.clip();
  const l = g.createLinearGradient(50, 8, 14, 56); l.addColorStop(0, '#d9784f'); l.addColorStop(.42, '#a94a2a'); l.addColorStop(1, '#3f160b'); g.fillStyle = l; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 5; i++) { const [ax, ay] = edge[i * 2 % n], [bx, by] = edge[(i * 2 + 2) % n]; g.beginPath(); g.moveTo(32 + rnd(-7, 7), 32 + rnd(-7, 7)); g.lineTo(ax, ay); g.lineTo(bx, by); g.fillStyle = i % 2 ? 'rgba(45,12,4,.28)' : 'rgba(255,190,150,.16)'; g.fill(); }
  for (let i = 0; i < 130; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(35,10,4,.3)' : 'rgba(255,196,160,.22)'; g.fillRect(rnd(0, 64), rnd(0, 64), rnd(1, 3), rnd(1, 2.4)); }
  return c;
});
function dust(x, y, n) {
  for (let i = 0; i < n; i++) bits.push({ x: x + rnd(-20, 40), y: y + rnd(-6, 12), vx: -rnd(20, 620) * (W / 1440 + .3), vy: -rnd(60, 640) * (H / 900), r: (i % 4 ? rnd(.8, 2.4) : Math.pow(Math.random(), 3) * 21 + 3) * Math.max(.55, Math.min(1, W / 1300)), turn: rnd(0, 6), spin: rnd(-4, 4), s: i % stones.length });
}
function dirt(dt) {
  ctx.clearRect(0, 0, W, H);
  const stamp = (img, b, q) => { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.turn); ctx.drawImage(img, -q, -q, q * 2, q * 2); ctx.restore(); };
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 620 * dt; b.turn += b.spin * dt; if (b.y < H + 40) stamp(stones[b.s], b, b.r); }
}
function fly(j, bike) {
  cancelAnimationFrame(raf); jump = j; chosen = bike; mine.setAttribute('d', curve(j)); read(j);
  if (!bike) return refuse(j);
  show(bike.id); if (calm) { put(bike.id, X(j), Y(j), 0, NEAR); return land(j, bike); }
  set('fly'); bits = []; const long = 900 + sums(j).air * 190; let t0 = 0, last = 0, thrown = 0;
  els[bike.id].style.transition = 'none';
  const step = now => {
    t0 ||= now; const t = Math.min(1, (now - t0) / long), k = 1 - Math.pow(1 - t, 2.6), dt = last ? Math.min(.04, (now - last) / 1000) : 0; last = now;
    const x = lipX + size * .5 - (lipX + size * .5 - X(j)) * k, on = Math.min(x, lipX), y = x > lipX ? lipY + (x - lipX) * .5 : yAt(j, x);
    const slope = x > lipX ? .5 : 2 * (lipY - Y(j)) * (on - X(j)) / (lipX - X(j)) ** 2;
    put(bike.id, x, y, Math.atan(slope) * 57.3, .8 + (NEAR - .8) * k);
    if (thrown < 240 && x < lipX + size * .3) { dust(lipX - 10, lipY + size * .16, 60); thrown += 24; }
    dirt(dt * Math.pow(1 - t, 1.3) * 1.5);
    if (t < 1) raf = requestAnimationFrame(step); else { els[bike.id].style.transition = ''; land(j, bike); }
  };
  raf = requestAnimationFrame(step);
}
function land(j, b) {
  const s = sums(j); set('one');
  $('pick').innerHTML = `<h2>${b.name}</h2><p class="money">${b.price}</p><p>${b.line} Built for up to ${b.up} ft; this jump is ${Math.round(j.up)} ft up and ${s.far} ft long.</p>
    <p class="acts"><a class="go" href="${b.page || `ride.html?bike=${b.id}`}">${b.page ? 'See it land' : 'Ride it'}</a>${b.page ? `<a href="ride.html?bike=${b.id}">Ride it</a>` : ''}<button type="button" id="back">Show all four</button></p>`;
  $('back').onclick = () => { const id = b.id; all(); els[id].focus({ preventScroll: true }); }; history.replaceState(null, '', '?bike=' + b.id);
}
function refuse(j) {
  show('long', true); put('long', X(j), Y(j), 0); set('one');
  $('pick').innerHTML = `<h2>No.</h2><p>${Math.round(j.up)} ft up and ${sums(j).far} ft long. We don&rsquo;t sell a bike for that, and we would talk you out of buying one from somebody else.</p><p class="acts"><button type="button" id="back">Show all four</button></p>`;
  $('back').onclick = all;
}

let grab = null;
const spot = e => { const r = sky.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
sky.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a, .say button')) return; const [x, y] = spot(e), b = e.target.closest('.bike'); grab = { x, y, id: b?.id, moved: false, touch: e.pointerType === 'touch', ox: 0, oy: 0 }; if (b) { const k = state === 'all' ? BIKES.find(q => q.id === b.id) : jump; grab.ox = X(k) - x; grab.oy = Y(k) - y; } if (b || !grab.touch) sky.setPointerCapture(e.pointerId); });
sky.addEventListener('pointermove', e => { if (!grab || (grab.touch && !grab.id)) return; const [x, y] = spot(e); if (!grab.moved && Math.hypot(x - grab.x, y - grab.y) < 6) return; grab.moved = true; drag(x + grab.ox, y + grab.oy); });
sky.addEventListener('pointerup', e => {
  if (!grab) return; const g = grab, [x, y] = spot(e); grab = null;
  if (g.moved) return fly(jump, chosen);
  if (g.id) { if (state === 'all') own(g.id); return; }
  if (y < lipY - 8 && x < lipX - 20) { drag(x, y); fly(jump, chosen); }
});
sky.addEventListener('pointercancel', () => { if (grab?.moved) all(); grab = null; });
const own = id => { const b = BIKES.find(q => q.id === id); fly({ up: b.up, dx: b.dx }, b); };
BIKES.forEach(b => els[b.id].addEventListener('click', e => { if (e.detail === 0) own(b.id); })); // keyboard
addEventListener('keydown', e => { if (e.key === 'Escape' && state !== 'all') all(); });
addEventListener('resize', measure);
measure(); document.fonts?.ready.then(measure);
const asked = new URLSearchParams(location.search).get('bike'); if (BIKES.some(b => b.id === asked)) own(asked);
