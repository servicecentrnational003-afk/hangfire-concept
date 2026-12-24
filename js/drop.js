import { View } from './view.js';
import { Orbit } from './orbit.js';
import { fork, middle, LANDED as LAST } from './landing.js';
const land = document.getElementById('land'), used = document.getElementById('used'), caps = [...document.querySelectorAll('.cap')];
const small = innerWidth < 821 && Math.min(innerWidth, innerHeight) * (devicePixelRatio || 1) < 1000, folder = `img/land/${small ? 's' : 'l'}`;
let view; try { view = new View(document.getElementById('view'), { zoom: innerWidth / innerHeight > 1.8 ? 1 : 1.12, align: 0, top: .8, foot: 150, wide: 1.72 }); } catch { document.querySelector('.pin').style.background = `url(${folder}/40.webp) 50% 60% / cover`; }
const film = new Orbit(folder, LAST); film.load();
let at = 0, was = -1, dirty = true;
function frame() {
  const r = land.getBoundingClientRect(), goal = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
  if (r.bottom > 0 && r.top < innerHeight) {
    const old = at; at += (goal - at) * .16; if (Math.abs(goal - at) < .0006) at = goal;
    const pos = at * LAST; film.want(pos, at >= old ? 1 : -1); const i = film.near(pos);
    if (view && i >= 0 && (i !== was || dirty)) { was = i; dirty = false; view.place(.485); view.follow(middle(at), 1); // the camera comes down with the bike
      view.held.fill(null); view.put(0, film.pics.get(i), 'f' + i); view.draw({ mix: 0, turn: 0, clock: 0, amount: 0, lean: [0, 0] }); }
    used.textContent = Math.max(fork(at), 0).toFixed(1);
    let on = caps[0]; for (const c of caps) if (at >= +c.dataset.at) on = c; for (const c of caps) c.classList.toggle('on', c === on);
  }
  requestAnimationFrame(frame);
}
let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { view?.resize(); dirty = true; }, 60); });
requestAnimationFrame(frame);
