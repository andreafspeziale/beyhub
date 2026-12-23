import { assembly, finish, mount, resin, zinc } from '../assembly.mjs';
import { addBit, addRatchet } from '../base.mjs';
import { facets, fluted, lathe, loft, plate, polar, tau } from '../geometry.mjs';
import { chipWell, screws, socket } from '../hardware.mjs';

const { model, blade, ratchet, bit } = assembly();
export default model;
const graphite = finish('Graphite armour',0x3b3a3f,.18,.33,.21);
const black = finish('Obsidian well',0x17171a,.19,.22,.31);
const gold = finish('Satin gold',0xf1b747,.61,.34,.2);
const shade = finish('Bronze inset',0x8d4111,.23,.41,.12);

// Seven swept escarpments. The pronounced high/low fold in the skirt is the
// boundary with the second, dark layer, not a horizontal division of the blade.
const crest = [
  // angle, inner, keel, outside, top height, hem
  [-33.3,21.1,21.58,21.9,5.41,3.09],[-31,20.57,21.43,22.61,6.21,2.64],
  [-26.4,20.33,21.62,23.82,7.32,2.21],[-24.11,20.02,21.7,24.18,7.53,1.86],
  [-14.6,18.39,21.31,23.97,7.69,.91],[-5.34,16.84,21.43,24.03,7.93,.13],
  [1.61,15.55,21.57,24.33,8.15,.32],[5.71,15.01,21.73,23.44,8.28,.94],
  [12.36,14.46,20.08,21.71,8.19,2.04],[21.3,14.02,17.45,19.63,8.01,3.38],
  [27.54,13.91,16.78,18.27,7.83,3.82],[33.44,14.24,16.21,17.59,7.61,4.03],
  [40.12,15.21,16.77,17.33,6.94,3.84],[43.61,16.31,16.91,17.15,5.88,3.56],
];
const curl = facets(crest.map(([a,r,k,b,h,y])=>{
  const v=(x,z)=>polar(a,x,z);
  return [v(r,y+.45),v(r,h-2.52),v(r*.76+k*.24,h-1.59),v(k,h),
    v(b-.48,h-1.39),v(b,h-2.09),v(b-.19,y+.59),v(b-.54,y),v(k,y+.37)];
}),[.09,.16,.27,.24,.23,.19,.15,.15,.1],.39);
const spine = loft([[-32,15.66,18.2,6.52],[-26,14.12,17.21,7.1],[-20.93,13.82,16.67,7.11],
  [-13.27,13.83,16.09,6.91],[-4,14.15,15.84,6.84],[6.4,13.98,15.76,7.06],
  [17.34,13.64,16.65,7.51],[26.35,13.86,16.12,7.32],[30.5,14.18,15.75,6.88]]
  .map(([a,r,b,h])=>[polar(a,r,1.4),polar(a,r,h-1.38),polar(a,r+.53,h-.18),
    polar(a,b-.49,h),polar(a,b,h-.46),polar(a,b,1.24)]),[.13,.23,.31,.24,.16,.14],3);
mount(blade,'Leon crest',zinc,[curl,spine],7);
const fleck = facets([[21.7,18.21,18.91,5.09],[25.21,18.33,19.51,5.63],
  [28.92,18.37,19.64,5.6],[30.1,18.39,18.81,5.23]].map(([a,r,b,h])=>[
    polar(a,r,1.62),polar(a,r,h-.24),polar(a,(b+r)*.5,h),polar(a,b,h-.27),polar(a,b,1.38),
  ]),[.05,.06,.13,.05,.05]);
mount(blade,'Reveal stud',zinc,[fleck],7);
mount(blade,'Recess in fold',black,[facets([[19.2,18.23,19.04,3.79],[24.3,17.91,20.43,4.56],
  [30.2,18.02,20.38,4.87],[34.71,18.11,18.65,4.17]].map(([a,r,b,h])=>[
    polar(a,r,1.22),polar(a,r,h),polar(a,b,h-.16),polar(a,b,1.18),
  ]),[.08,.16,.14,.12])],7);
const wall = facets(crest.slice(1,-2).map(([a,r,k,b,h,y])=>{
  const edge=b-.46;
  return [polar(a,r,-3.13),polar(a,r,2.53),polar(a,k,y+.51),polar(a,edge,y-.03),
    polar(a,edge+.06,y-.51),polar(a,edge-.38,-2.72),polar(a,edge-1.09,-3.91),polar(a,r,-3.76)];
}), [.12,.18,.1,.19,.18,.26,.22,.12],.42);
mount(blade,'Black counterfold',graphite,[wall],7);
mount(blade,'Stepped armour',black,[fluted(7,[[0,.4],[.13,.66],[.26,1.43],[.32,2.58],
  [.4,2.57],[.73,2.21],[.87,1.27],[.953,1.03]],(d)=>[[12,-3.01],[12.86,2.31],[17.35+d,3.64],
  [19.33+d,3.29],[19.21+d,.96],[18.97+d,-3.72],[18.31+d,-4.48],[16.3,-4.72]],
  [.12,.11,.17,.22,.1,.14,.23,.1])]);
socket(blade,graphite);
screws(blade,graphite,3,.09,18.37,-4.09);
chipWell(blade,black,graphite,8.84,6.21);

// The three gold tabs are swept in the other direction, over the chip lip.
const jaw = facets([[14.91,-2.67,2.08,1.33],[13.79,-4.71,4.5,2.06],
  [11.21,-4.84,3.58,2.63],[9.19,-4.92,2.09,6.55],[7.93,-4.88,-.24,6.57],
  [6.71,-4.11,-1.83,6.59],[6.62,-2.92,-2.27,6.68]]
  .map(([z,a,b,y])=>[[a+.28,z,y],[a,z,7.5],[a+.36,z,7.95],[a*.33+b*.67,z,8.02],
    [b,z,7.65],[b-.16,z,y]]),[.15,.14,.19,.23,.13,.12]);
const pits=[[-3.02,8.62],[-1.08,10.96],[-3.07,10.73]];
const holes = pits.map(([x,z])=>Array.from({length:16},(_,i)=>[x+.85*Math.sin(i*tau/16),z+.85*Math.cos(i*tau/16)]));
const bevel = plate([[-4.19,7.31],[-4.32,12.43],[2.41,13.34],[-2.41,7.28]],holes,7.75,8.25,.14);
mount(blade,'Golden mane',gold,[jaw,bevel],3,Math.PI);
mount(blade,'Mane stamp',shade,pits.map(([x,z])=>lathe([[0,7.86],[.85,7.89],[.85,8.1],
  [.5,8.06],[0,8.04]],16).translate(x,0,z)),3,Math.PI);
const seat=addRatchet(ratchet,'7-60',graphite,resin('Smoked insert',0x8a8882,.34));
ratchet.rotation.y=tau/14;
addBit(bit,'GN',seat,0xb9d7c9);
