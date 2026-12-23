import { finish, mount, steel } from './assembly.mjs';
import { fluted, lathe, plate, polar, tau } from './geometry.mjs';

// Perimeter stations: fraction of one repeat, radial rise (mm), panel recess.
// The 1-80 has a single high shoulder, not a uniform eccentric cylinder.
const shoulders = {
  '3-85': [[0,0],[.05,0],[.08,.25],[.11,.19],[.17,.13,1],[.24,0,1],[.32,0],
    [.38,.31],[.432,1.78],[.45,1.98],[.53,2.04],[.562,1.74],[.585,.62],[.625,.35],
    [.68,.14],[.69,.09,1],[.87,0,1],[.9,0],[.96,0]],
  '3-60': [[0,0],[.064,.06],[.071,0,1],[.24,0,1],[.26,.12],[.35,.47],
    [.423,1.92],[.45,2.18],[.535,2.14],[.561,1.97],[.59,.74],[.69,0],[.76,0,1],[.9,0,1],[.92,0]],
  '3-80': [[0,0],[.05,.21],[.12,.17],[.13,.08,1],[.25,0,1],[.27,.06],[.33,.51],
    [.408,1.88],[.45,2.12],[.535,2.12],[.566,1.7],[.623,.26],[.669,0],[.7,0,1],[.88,.02,1],[.9,.17]],
  '1-80': [[0,0],[.04,0],[.07,.25],[.08,.25,1],[.145,0,1],[.16,0],[.23,0],[.28,0],
    [.31,.18,1],[.345,.15,1],[.367,.3],[.4,.77],[.443,2.04],[.47,2.61],[.52,2.73],
    [.536,2.67],[.566,1.22],[.602,.64],[.65,.06],[.675,0,1],[.726,.09,1],[.753,.06],
    [.788,0],[.818,0],[.869,.19],[.88,.3,1],[.92,.28,1],[.93,.18],[.966,0]],
  '4-80': [[0,0],[.06,.27],[.13,.21],[.162,0,1],[.266,0,1],[.29,.18],
    [.368,.53],[.424,1.98],[.45,2.13],[.56,2.13],[.592,1.91],[.645,.5],[.714,.07],[.735,0,1],[.92,0,1],[.95,0]],
  '7-60': [[0,0],[.086,.07],[.118,.49],[.155,.48],[.19,.1],[.25,0],
    [.325,.6],[.392,1.24],[.64,1.24],[.72,.56],[.77,.18],[.835,.1],[.861,.47],[.92,.47],[.947,0]],
  '5-60': [[0,0],[.084,.11],[.155,.03,1],[.226,.03,1],[.27,.15],[.341,.65],
    [.397,1.93],[.425,2.15],[.57,2.15],[.617,1.93],[.674,.65],[.793,.13],[.827,.1,1],[.92,0,1],[.951,0]],
};

export function addRatchet(part, name, shell, insert) {
  const [count, height] = name.split('-').map(Number);
  const simple = name === '3-85', wall = name === '7-60';
  const top = -5.27, y = top - height / 10;
  const edge = y + (wall ? 0.58 : 1.8), outer = wall ? 17.96 : 16.22;
  mount(part, name + ' crown', shell, [fluted(count, shoulders[name], (rise, recess = 0) => {
    const r = outer + rise, d = recess * 0.46;
    if (wall) {
      return [[13.6,edge+.22],[13.6,top],[15.44,top],[16.18,top+.64],[r-.39,top+.64],
        [r,top+.29],[r,top-.16],[r-.09,edge+1.11],[r-.21,edge+.73],[r-.47,edge+.32],
        [r-.84,edge+.06],[r-1.11,edge],[14,edge]];
    }
    return [[13.6,edge+0.44],[13.6,top],[15.52,top],[r-0.48,top-0.65],
      [r,top-1.21],[r,top-1.87],[r-.19-d,top-2.08],[r-.19-d,edge+1.31],
      [r,edge+1.12],[r,edge+0.94],[r-0.87,edge+0.11],[r-1.09,edge],[14,edge]];
  }, [0.08,0.07,0.14,0.17,0.12,0.06,0.06,0.06,0.08,0.08,0.15,0.1,0.08])]);
  if (shell.transmission) {
    // The ribs behind the translucent cover reflect through it, not on top of it.
    const web = finish('Inner web', shell.color.clone().multiplyScalar(.72), 0.19, 0.24);
    mount(part, 'Inner web', web, [fluted(24, [[0,0],[.18,0],[.24,1],[.39,1],[.5,0],[.76,0]],
      (d) => [[13.87,edge+.5],[14.18,top-.08],[15.13+d*.72,top-.74],[15.43+d*.36,top-1.83],
        [15.13+d*.42,edge+1.38],[14.24,edge+.47]], [.04,.04,.06,.05,.09,.05])]);
  }
  const stop = wall ? 18.1 : 17.42;
  mount(part, 'Shoulder latch', shell, [plate([[-2,14.3],[-1.95,16.7],[-1.1,stop],
    [1.17,stop],[1.87,16.68],[2.01,14.3]], [], top-1.94, top-0.24, 0.15)], count, Math.PI/count);

  const collar = [[4.72,y+1.3],[5.48,y+0.08],[7.95,y+0.08],[8.29,y+0.28],
    [9.44,y+1.46],[10.04,y+1.71],[12.82,y+1.71],[12.99,y+1.62],[13.14,y+1.44],
    [13.68,y+1.44],[14.01,y+1.73],[14.05,y+2.32],[13.73,top-0.26],[5,top-0.26],[4.72,y+1.3]];
  if (simple) {
    // The 85-series retainer is a single open ring with opposed moulded slots.
    const range = (from,to,step) => Array.from({length:(to-from)/step+1}, (_,i)=>from+i*step);
    const slots = [-32,148].map((start) => [
      ...range(0,34,2).map(a => polar(a+start, 12.56)),
      ...range(0,34,2).reverse().map(a => polar(a+start, 10.15)),
    ]);
    mount(part, 'Open ring', insert, [
      lathe([[4.72,y+1.3],[5,y+0.1],[7.97,y+0.1],[8.41,y+0.44],[9.55,y+1.6],
        [9.7,top-0.5],[5.05,top-0.5],[4.72,y+1.3]], 56),
      plate(range(0,354,6).map(a => polar(a,14.04)),
        [range(0,354,6).map(a => polar(a,9.37)),...slots],y+1.77,top-0.32,0.14),
    ]);
  } else {
    // Concentric mould lines and interrupted pads catch light on the clear seat.
    // Leave the opposing openings in the 3-85 unobstructed.
    mount(part, 'Lock seat', insert, [
      lathe(collar, 64),
      lathe([[11.96,y+1.8],[12.06,y+1.48],[12.22,y+1.39],[12.39,y+1.48],
        [12.47,y+1.81],[11.96,y+1.8]], 64),
      fluted(12, [[0,0],[.19,0],[.23,.3],[.77,.3],[.81,0]], (d) => [
        [9.65,y+1.85],[11.27,y+1.84],[11.19,y+1.64-d],[9.85,y+1.62-d],
      ], [.03,.04,.06,.04]),
    ]);
    mount(part, 'Opposed locks', insert, [plate([[-1.6,8.22],[-1.34,12.93],
      [1.18,12.89],[1.66,8.24]], [],y+1.41,y+2.02,0.1)],2,Math.PI/2);
  }
  mount(part, 'Splined ferrule', insert, [
    fluted(18, [[0,0],[.13,0],[.2,.33],[.78,.33],[.86,0]], (d) => [
      [7.6,y+0.14],[7.67,y+1.68],[9.6+d,y+1.68],[8.25+d,y+0.09],[8+d,y],
    ], [0.025,0.03,0.04,0.06,0.035]),
    lathe([[13.03,y+1.64],[13.06,y+1.5],[13.28,y+1.35],[13.67,y+1.35],
      [13.86,y+1.6],[13.74,y+2],[13.03,y+1.64]],64),
  ]);
  mount(part, 'Index bosses', shell, [plate([[-0.72,14],[0.72,14],[0.67,outer-1.25],[-0.67,outer-1.25]],
    [],edge-0.18,edge+0.69,0.1)],count,tau/4);
  return y;
}

// Overall and visible lengths are independent measurements. The post enters the blade.
const sizes = { F:[29.7,12.3], N:[29.4,12.3], MN:[29.7,12.4], B:[29.8,12.4], GN:[29.4,12.0], P:[29.8,12.4] };
export function addBit(part, kind, seat, color) {
  const [length, exposed] = sizes[kind];
  const plastic = finish(kind + ' nylon', color, 0.05, 0.29, 0.24);
  const y = seat - exposed;
  const tip = {
    F: [[0,.2],[1.44,.2],[1.71,0],[2.88,0],[3.04,.16],[3.06,3.8],[3.33,4.27]],
    N: [[0,0],[.28,.05],[.59,.26],[2.84,2.11],[3.17,2.35],[3.22,2.72]],
    MN: [[0,2.81],[3.02,2.81],[3.31,3.03],[3.24,3.28]],
    B: Array.from({length:13}, (_,i) => [3.18*Math.sin(i*tau/48),3.18*(1-Math.cos(i*tau/48))]),
    GN: [[0,0],[.42,.12],[.82,.43],[2.92,2.06],[3.12,2.46]],
    P: [[0,0],[.49,.04],[.83,.25],[.9,.53],[1.64,.53],[1.92,.22],[2.87,.22],[3.1,.41],[3.15,3.61],[3.43,4.03]],
  }[kind];
  const band = kind === 'F' || kind === 'P' ? 4.77 : 3.85;
  const core = [...tip, [3.48,exposed-2.06],[4.63,exposed-1.74],[4.71,exposed+1.18],
    [3.67,exposed+1.67],[3.69,exposed+4.08],[band,exposed+4.53],[band,exposed+10.54],
    [3.64,exposed+11.1],[3.63,length-.25],[3.35,length],[0,length]];
  mount(part, kind + ' spindle', plastic, [lathe(core, 48).translate(0,y,0)]);
  if (kind === 'MN') {
    mount(part, 'Metal point', steel, [lathe([[0,0],[.27,.06],[.76,.45],[2.94,2.15],
      [3.04,2.36],[3.04,2.81],[2.94,3.07],[0,3.07]], 48).translate(0,y,0)]);
  }
  const end = y + tip.at(-1)[1] - (kind === 'GN' ? 1.04 : 0.18);
  const gear = kind === 'GN';
  mount(part, kind + ' gear', plastic, [
    fluted(12, [[0,0],[.16,0],[.23,.12],[.31,.91],[.38,1],[.62,1],[.69,.91],[.77,.12],[.84,0]],
      (d) => [[3.04,seat-1.7],[3.64+1.72*d,seat-1.79],[3.52+1.68*d,end+(gear?1.58:1.72)],
        [3.44+(gear?1.68:1.37)*d,end+(gear?1.44:1.27)],
        [gear ? 2.39 + 1.02*d : 3.14+0.48*d,end+0.09],[gear ? 1.88 : 2.91,end]],
      [0.04,0.1,0.13,0.17,0.11,0.04]),
    lathe([[3.22,-1.86],[6.54,-1.86],[6.79,-1.97],[7.48,-1.97],[7.78,-1.71],
      [7.85,-1.44],[7.86,-.47],[7.54,-.17],[7.12,-.04],[4.55,-.04],[3.22,-1.86]], 72).translate(0,seat,0),
  ]);
}
