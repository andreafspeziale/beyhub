import { assembly, finish, mount, resin, steel, zinc } from '../assembly.mjs';
import { addBit, addRatchet } from '../base.mjs';
import { facets, fluted, loft, polar } from '../geometry.mjs';
import { chipWell, metalGrips, screws, socket } from '../hardware.mjs';

const { model, blade, ratchet, bit } = assembly();
export default model;
const bottle = finish('Bottle green frame',0x026941,.1,.19,.54);
const green = resin('Emerald shield',0x019348,.49);
const mint = resin('Bright green bezel',0x22df29,.26);

// Three parapets dip inwards at the jaw. The separate outer lintels bridge the
// long, stepped sight slots without filling them in from below.
const parapet = [
  // angle, inside, peak, outside, height, skirt
  [-60,14.18,16.3,18.21,7.5,.65],[-48,14.13,16.24,18.34,7.54,.77],
  [-42,14.13,16.34,18.76,7.56,.78],[-38,14.18,17.41,21.72,7.71,.31],
  [-31,14.12,18.24,23.89,7.81,-.41],[-24,14.14,18.05,23.18,7.81,-1.31],
  [-21,15.38,18.25,22.76,7.68,-1.72],[-16,17.43,19.83,23.47,7.06,-2.12],
  [-10.1,19.14,20.76,23.96,6.81,-2.63],[-8.4,19.24,20.36,23.38,6.6,-2.75],
  [0,19.98,21.16,23.91,6.58,-2.73],[8.4,19.23,20.38,23.36,6.49,-2.75],
  [10.1,19.11,20.88,23.91,6.84,-2.57],[16,17.63,19.63,23.49,7.13,-2.21],
  [21,15.19,18.46,22.79,7.64,-1.53],[24,14.06,18.29,23.21,7.88,-1.34],
  [31,14.24,18.31,23.83,7.76,-.36],[38,14.12,17.35,21.67,7.68,.32],
  [42,14.06,16.41,18.72,7.53,.66],[48,14.16,16.21,18.29,7.54,.79],
];
const towers = Array.from({length:3},(_,i) => parapet.map(([a,r,b,c,h,y])=>{
  const v=(x,z)=>polar(a+i*120,x,z);
  return [v(r,y+.46),v(r,h-1.79),v(r+.76,h-.32),v(b,h),v(c-.44,h-2.11),
    v(c,h-3.01),v(c-.41,y+1.17),v(c-1.16,y+.14),v(b,y+.33)];
})).flat();
mount(blade,'Crenellated shell',zinc,[facets(towers,[.11,.17,.13,.2,.12,.11,.18,.15,.12],.23,true)]);
const lintel = facets([
  [31.1,18.41,23.38,6.94,.41],[33.01,18.02,23.89,7.12,-.27],[38.62,18.45,23.87,7.21,-1.1],
  [41.83,19.59,23.91,7.42,-1.72],[45.33,20.78,23.89,7.36,-2.66],[49.42,20.83,23.93,7.49,-2.76],
  [51.7,20.39,23.48,7.09,-2.68],[60,20.57,23.85,6.94,-2.56],
  [68.3,20.39,23.44,7.04,-2.7],[70.51,20.91,23.94,7.46,-2.72],[74.62,20.83,23.82,7.38,-2.66],
  [78.88,19.54,23.91,7.46,-1.6],[81.42,18.53,23.88,7.32,-.94],[87.2,18.12,23.89,7.24,-.38],
  [89.3,18.37,23.32,6.79,.41],
].map(([a,r,b,h,y])=>[polar(a,r,y+.54),polar(a,r,h-1.23),polar(a,r+.64,h-.46),
  polar(a,b-1.33,h),polar(a,b,h-2.82),polar(a,b-.36,y+1.44),polar(a,b-1.07,y+.6),polar(a,r+.52,y+.41)]),
  [.13,.12,.17,.15,.13,.17,.15,.18]);
mount(blade,'Visor lintel',zinc,[lintel],3);
// Paired narrow stamps either side of the arris.
const stamps = [-1,1].map(sign => loft([[19.98,.07,6.49],[20.23,.22,6.56],[21.04,.22,6.61],
  [22.39,.23,6.05],[22.68,.08,5.89]].reverse().map(([r,w,h]) => {
    const x=sign*(2.83+(r-19.98)*.26);
    return [[x-w,r,h-1.06],[x-w,r,h],[x,r,h+.11],[x+w,r,h],[x+w,r,h-1.04]];
  }),[.03,.07,.08,.07,.03],2));
mount(blade,'Guard stamps',steel,stamps,3);

const shield = facets([[-8.62,12.67,13.63,5.23],[-7.7,11.63,15.81,6.14],[-5.44,11.74,18.45,6.39],
  [0,12.05,19.62,6.74],[5.44,11.74,18.45,6.39],[7.7,11.63,15.81,6.14],[8.62,12.67,13.63,5.23]]
  .map(([x,r,b,h]) => [[x,r,-2.43],[x,r,2.62],[x,r*.67+b*.33,h-2.16],[x,b-.68,h],
    [x,b,h-.73],[x,b,-1.91],[x,b-1.67,-2.92]]),[.1,.16,.14,.17,.14,.13,.17]);
mount(blade,'Emerald escutcheon',green,[shield],3);
const ridges = [0,1.28].map(d => facets([[-5.91,16.91,6.34],[-4.2,16.67,6.47],[-2.74,15.78,6.45],
  [0,17.36,6.69],[2.74,15.78,6.45],[4.2,16.67,6.47],[5.91,16.91,6.34]]
  .map(([x,z,h])=>[[x,z+d-.24,h-1.44],[x,z+d-.21,h-.11],[x,z+d,h+.06],
    [x,z+d+.19,h-.03],[x,z+d+.19,h-.82]]),[.03,.06,.08,.06,.04],.11));
mount(blade,'Twin chevrons',bottle,ridges,3);
mount(blade,'Stepped chassis',green,[fluted(3,[[0,2.86],[.116,2.57],[.17,2.07],[.26,1.69],
  [.28,2.07],[.36,.06],[.44,0],[.5,0],[.56,0],[.64,.06],[.72,2.07],[.74,1.69],[.83,2.07],[.884,2.57]],
  (d)=>[[10,-3.14],[10,.57],[16.55+d,.57],[17.51+d,.12],[17.61+d,-1.04],
    [17.27+d,-2.88],[16.63+d,-3.55],[15.81,-3.55]], [.12,.13,.21,.24,.14,.17,.14,.15])]);
socket(blade,green);
screws(blade,green,3,.39,18.61,-3.48);
chipWell(blade,bottle,mint,8.94,6.48);
metalGrips(blade,Math.PI);
const seat=addRatchet(ratchet,'3-80',resin('Ocean green lock',0x009564,.37),resin('Clear core',0xd6f2ea,.36));
addBit(bit,'N',seat,0x00b764);
