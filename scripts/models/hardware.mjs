import { mount, printChip, recess, steel, zinc } from './assembly.mjs';
import { facets, fluted, lathe, plate, polar } from './geometry.mjs';

// Back the clear moulding with a deeper colour. The print sits in a narrow retaining lip.
export function chipWell(blade, body, bezel, radius, height, angle = 0) {
  const r = radius, h = height;
  mount(blade, 'Hub bowl', body, [lathe([
    [0,-3.37],[15.55,-3.37],[15.71,-3.08],[15.69,1.28],[15.48,1.65],
    [15.28,1.69],[14.85,1.16],[14.59,1.02],[12.71,1.02],[12.15,1.19],
    [r+1.75,2.69],[r+1.41,h-1.46],[r+0.54,h-0.2],[r-0.16,h-0.07],[0,h-0.07],
  ], 64)]);
  mount(blade, 'Lock channels', body, [
    fluted(3, [[0,0],[.062,0],[.07,.68],[.14,.68],[.154,0],[.22,0],[.3,0],
      [.39,0],[.55,0],[.72,0],[.81,0],[.82,.56],[.9,.56],[.92,0]],
      (d) => [[11.74,1.12],[11.83,1.84+d],[13.46,1.6+d],[14.97,1.77+d],
        [15.38,3.81],[15.9,4.05],[16.24,3.42],[16.22,.14],[13.3,.55]],
      [0.04,0.08,0.08,0.07,0.1,0.18,0.06,0.1,0.1]),
  ]);
  mount(blade, 'Chip bezel', bezel, [
    fluted(12, [[0,0],[.09,0],[.13,.42],[.92,.42],[.97,0]],
      (d) => [[r-.1,h-.6],[r+.38,h-.19],[r+1.09+d,h-.55],[r+1.52+d,h-1.38],
        [r+1.44+d,h-2.97],[r+.11,h-3.67]], [0.04,0.09,0.12,0.14,0.08,0.04]),
    lathe([[r-.12,h-.51],[r+.64,h-.62],[r+.56,h-.11],[r+.29,h+.14],
      [r+.15,h+.16],[r-.05,h+.07],[r-.12,h-.51]], 80),
  ]);
  printChip(blade, r, h, angle);
}

// The metal tabs in the BX release bridge the bowl and narrow above the print.
export function metalGrips(blade, angle, bolt = false) {
  const sections = bolt
    ? [[17.31,4.41,1.42],[14.9,4.05,2.03],[12.2,3.45,2.71],[9.1,2.39,6.69],[7.29,.71,6.93]]
    : [[16.44,3.43,1.83],[15.59,3.25,1.92],[12,2.7,3.39],[10.4,2.29,6.08],
      [9.12,1.93,6.89],[7.93,.89,7.04],[7.75,.45,7.19]];
  const wedge = facets(sections.map(([z,w,base]) => [
    [-w*.8,z,base],[-w,z,7.35],[-w*.73,z,8.04],[0,z,8.15],
    [w*.73,z,8.04],[w,z,7.35],[w*.8,z,base],
  ]), [.09,.12,.12,.08,.12,.12,.09], .31);
  mount(blade, 'Cast jaw', zinc, [wedge], 3, angle);
  if (bolt) {
    mount(blade, 'Jaw boss', zinc, [
      lathe([[0,7.78],[2.42,7.92],[2.46,8.07],[2.16,8.34],[1.61,8.34],[1.54,8.16],[0,8.16]],24).translate(0,0,12.67),
      lathe([[0,7.99],[1.37,8.15],[1.37,8.29],[1.21,8.44],[0,8.44]],6).translate(0,0,12.67),
    ], 3, angle);
  } else {
    const key = [[-.41,10.12],[-.64,12.21],[-.48,12.67],[.48,12.67],[.64,12.21],[.41,10.12],[0,9.69]];
    mount(blade, 'Split line', steel, [
      plate([[-.08,7.64],[.08,7.64],[.1,16.38],[-.1,16.38]], [],8.1,8.23,.04),
      plate(key, [],8.11,8.32,.12),
    ], 3, angle);
    mount(blade, 'Recess edge', zinc, [plate(key,[],8.25,8.39,.035)],3,angle);
  }
}

// The small screw bosses sit outside the socket, just inside the cast edge.
export function screws(blade, body, count, angle, radius, y = -3.33) {
  const boss = (geometry) => geometry.translate(0, y, radius);
  mount(blade, 'Screw socket', body, [boss(lathe([
    [1.25,-0.65],[1.61,-0.88],[2.03,-0.79],[2.34,-0.4],[2.28,0.48],[1.25,0.48],[1.25,-0.65],
  ], 32))], count, angle);
  mount(blade, 'Retaining screw', steel, [boss(lathe([
    [0.4,-0.95],[0.64,-1.06],[1.07,-1.05],[1.29,-0.91],[1.37,-0.74],[1.35,0.1],[0.4,0.1],[0.4,-0.95],
  ], 24))], count, angle);
  const cross = Array.from({ length: 4 }, (_, n) => [[-12,0.92],[12,0.92],[45,0.33]]
    .map(([a, r]) => polar(a + 90*n, r))).flat();
  mount(blade, 'Cross-head drive', recess, [boss(plate(cross, [], -1.07, -0.37, 0.02))], count, angle);
}

export function socket(blade, body) {
  mount(blade, 'Collar seat', body, [
    lathe([[0,-5.43],[14.26,-5.43],[15.25,-5.24],[16.14,-4.53],[16.65,-3.81],
      [16.76,-3.2],[16.5,-2.9],[0,-2.89]], 64),
    fluted(12, [[0,0],[0.09,0],[0.12,0.55],[0.45,0.55],[0.49,0],[0.75,0]],
      (d) => [[14,-5.19],[16.77,-3.72],[17.03+d,-3.66],[17+d,-4.08],[16.21+d,-4.57]],
      [0.09,0.1,0.08,0.1,0.1]),
  ]);
}
