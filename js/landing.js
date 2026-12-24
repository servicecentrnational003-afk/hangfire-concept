// What the landing clip shows at each point, 0..1. Used by the home page and by drop-450.html.
const track = (list, p) => { for (let i = 1; i < list.length; i++) if (p <= list[i][0]) { const [a, x] = list[i - 1], [b, y] = list[i], t = Math.max(0, (p - a) / (b - a)); return x + (y - x) * t * t * (3 - 2 * t); } return list.at(-1)[1]; };
// inches of fork used: hangs open, closes, comes back to where the bike rests
export const fork = p => track([[0, 0], [.33, 0], [.54, 10.9], [.62, 10.9], [.8, 3.4], [1, 3.4]], p);
// height of the middle of bike and rider in the picture, so the camera can follow them down
export const middle = p => track([[0, .41], [.34, .53], [.5, .55], [.73, .52], [1, .48]], p);
export const LANDED = 71;
