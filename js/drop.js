import { View } from './view.js';
import { Orbit } from './orbit.js';
const LAST = 71, TRAVEL = 12.2, land = document.getElementById('land'), used = document.getElementById('used'), caps = [...document.querySelectorAll('.cap')];
const small = innerWidth < 821 && Math.min(innerWidth, innerHeight) * (devicePixelRatio || 1) < 1000, folder = `img/land/${small ? 's' : 'l'}`;
let view; try { view = new View(document.getElementById('view'), { zoom: 1.12, align: 0, top: .8, foot: 150, wide: 1.72 }); } catch { document.querySelector('.pin').style.background = `url(${folder}/40.webp) 50% 60% / cover`; }
const film = new Orbit(folder, LAST); film.load();
// inches of fork used at each point of the landing: hangs open, closes, comes back to where the bike rests
const FORK = [[0, 0], [.33, 0], [.54, 10.9], [.62, 10.9], [.8, 3.4], [1, 3.4]];
const fork = p => { for (let i = 1; i < FORK.length; i++) if (p <= FORK[i][0]) { const [a, x] = FORK[i - 1], [b, y] = FORK[i], t = (p - a) / (b - a); return x + (y - x) * t * t * (3 - 2 * t); } return 3.4; };
let at = 0, was = -1, dirty = true;
function frame() {
  const r = land.getBoundingClientRect(), goal = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
  if (r.bottom > 0 && r.top < innerHeight) {
    const old = at; at += (goal - at) * .16; if (Math.abs(goal - at) < .0006) at = goal;
    const pos = at * LAST; film.want(pos, at >= old ? 1 : -1); const i = film.near(pos);
    if (view && i >= 0 && (i !== was || dirty)) { was = i; dirty = false; view.place(.485); if (!view.tall) view.box.y = (view.H - view.box.h) * (.12 + .75 * Math.min(1, at / .36)); // the camera comes down with the bike
      view.held.fill(null); view.put(0, film.pics.get(i), 'f' + i); view.draw({ mix: 0, turn: 0, clock: 0, amount: 0, lean: [0, 0] }); }
    used.textContent = Math.max(fork(at), 0).toFixed(1);
    let on = caps[0]; for (const c of caps) if (at >= +c.dataset.at) on = c; for (const c of caps) c.classList.toggle('on', c === on);
  }
  requestAnimationFrame(frame);
}
let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { view?.resize(); dirty = true; }, 60); });
requestAnimationFrame(frame);
