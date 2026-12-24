import { BIKES } from './data.js';
import { sunrise, clock, today } from './sun.js';
const $ = id => document.getElementById(id), form = $('book'), [y, m, d] = today();
// the next eight weekend mornings, starting tomorrow
const days = []; for (let i = 1; days.length < 8; i++) { const t = new Date(Date.UTC(y, m - 1, d + i)); if (t.getUTCDay() % 6 === 0) days.push({ t, up: sunrise(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()) }); }
const say = (t, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(t), long = t => say(t, { weekday: 'long', month: 'long', day: 'numeric' });
$('days').lastElementChild.innerHTML = days.map((q, i) => `<label><input type="radio" name="day" value="${i}"${i ? '' : ' checked'}><span>${say(q.t, { weekday: 'short', month: 'short', day: 'numeric' })}<small>${clock(q.up)}</small></span></label>`).join('');
const asked = new URLSearchParams(location.search).get('bike'), first = BIKES.some(b => b.id === asked) ? asked : 'drop';
$('which').lastElementChild.innerHTML = BIKES.map(b => `<label><input type="radio" name="bike" value="${b.id}"${b.id === first ? ' checked' : ''}><span><img src="img/bikes/${b.id}.webp" alt="" width="1000" height="645">${b.name}<small>jumps up to ${b.up} ft</small></span></label>`).join('');
$('boot').innerHTML = Array.from({ length: 11 }, (_, i) => `<option${i === 5 ? ' selected' : ''}>${i + 5}</option>`).join('');
const get = () => { const f = new FormData(form); return { day: days[+f.get('day')], bike: BIKES.find(b => b.id === f.get('bike')), been: f.get('been'), who: (f.get('who') || '').trim(), mail: (f.get('mail') || '').trim(), boot: f.get('boot') }; };
function first_hill({ bike, been }) {
  if (been === null) return '';
  const n = +been; if (!n) return `You start on the flat, then on the 2 ft roller. ${bike.id === 'hush' ? 'The Hush is a good bike for it.' : 'We’ll put you on the Hush for the first hour.'}`;
  if (n < bike.up / 2) return `You start on the ${n} ft table. The ${bike.name} can do ${bike.up}, but it will wait.`;
  return `You start on the ${Math.min(n, bike.up)} ft table, and we go up from there if it looks right.`;
}
function update() { const g = get(), s = $('sun'); s.textContent = clock(g.day.up).replace(' ', ' ').toLowerCase(); s.dateTime = g.day.up.toISOString(); $('start').textContent = first_hill(g); }
form.addEventListener('change', update); update();

const RULES = [['who', g => g.who.length > 1, 'We need a name to shout across the paddock.'], ['mail', g => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g.mail), 'That email address doesn’t look complete.']];
form.addEventListener('submit', e => {
  e.preventDefault(); const g = get(), bad = RULES.filter(([id, ok]) => { const miss = !ok(g); $(id).setAttribute('aria-invalid', miss); return miss; });
  const text = bad.map(b => b[2]); if (g.been === null) text.push('Tell us the highest you’ve jumped, so we pick the right hill.');
  $('wrong').textContent = text.join(' ');
  if (text.length) { (bad.length ? $(bad[0][0]) : form.querySelector('[name=been]')).focus(); return; }
  const done = $('done'); form.hidden = true; done.hidden = false;
  done.innerHTML = `<h2></h2><p>${long(g.day.t)}, ${clock(g.day.up)}. The ${g.bike.name} will be warm and there will be boots in size ${g.boot}. ${first_hill(g)}</p><p>This is a design concept, so nothing was sent and no morning is really booked. In a real shop the confirmation would now be in your email.</p><p class="acts"><a class="go" download="hangfire-ride-day.ics">Add to calendar</a><button type="button">Change something</button></p>`;
  done.querySelector('h2').textContent = `See you at the ramp, ${g.who.split(/\s+/)[0]}.`;
  const st = t => t.toISOString().replace(/[-:]|\.\d+/g, ''), ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hangfire concept//EN', 'BEGIN:VEVENT', `UID:${st(g.day.up)}@hangfire.example`, `DTSTAMP:${st(new Date())}`, `DTSTART:${st(g.day.up)}`, `DTEND:${st(new Date(+g.day.up + 108e5))}`, `SUMMARY:Hangfire ride day (concept): ${g.bike.name}`, 'LOCATION:Moab\\, Utah', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  done.querySelector('a').href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  done.querySelector('button').onclick = () => { done.hidden = true; form.hidden = false; $('days').querySelector(':checked').focus(); };
  done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'start' });
});
for (const [id, ok] of RULES) $(id).addEventListener('input', () => { if ($(id).getAttribute('aria-invalid') === 'true' && ok(get())) { $(id).setAttribute('aria-invalid', false); $('wrong').textContent = ''; } });
