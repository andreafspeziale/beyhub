import { assembly, finish, mount, resin, steel, zinc } from '../assembly.mjs';
import { addBit, addRatchet } from '../base.mjs';
import { facets, fluted, lathe, polar, tau } from '../geometry.mjs';
import { chipWell, metalGrips, screws, socket } from '../hardware.mjs';

const { model, blade, ratchet, bit } = assembly();
export default model;
const stone = finish('Anthracite carrier',0x29272d,.25,.24,.31);
const gold = finish('Gold hub',0xeeaa23,.58,.23,.27);
const smoke = resin('Smoked nylon',0x292532,.14);

// Five wedge-shaped knuckles flow into three offset talon ridges each.
const knuckle = facets([
  [-27,15.76,17.32,20.08,5.93,-.27],[-23,15.96,18.81,22.36,6.21,-.51],
  [-18,16.44,18.91,23.97,6.76,-1.02],[-12,17,20.61,24.21,7.43,-1.27],
  [-5.86,17.61,21.77,23.44,7.71,-1.49],[.14,17.46,20.07,22.03,7.79,-1.87],
  [6.51,16.81,19.43,22.11,7.66,-1.24],[12.56,16.05,18.22,22.41,7.19,-1.41],
  [21.08,15.81,17.34,22.03,6.49,-1.78],[29.19,16.14,17.23,21.81,6.14,-1.32],
  [38.74,16.11,16.95,21.43,5.61,-.14],[47.46,16.16,16.73,20.12,4.72,.22],
  [53.3,16.44,16.62,16.94,4.54,-.68],
].map(([a,r,b,c,h,y]) => [polar(a,r,y+.34),polar(a,r,h-.33),polar(a,b,h),
  polar(a,c,h-2.32),polar(a,c-.28,y+1.08),polar(a,c-.84,y+.31),polar(a,b,y+.26)]),
  [.11,.19,.28,.23,.19,.12,.14],.33);
const claw = [
  [-3.67,21.62,21.97,6.88],[-1.2,20.27,22.96,7.46],[4.81,18.97,23.91,7.51],
  [12.31,18.43,24.44,7.59],[16.23,17.62,23.61,7.67],[24.53,16.36,22.51,7.42],
  [32.18,15.71,23.78,7.01],[40.31,15.69,23.32,6.38],[47.52,15.84,22.74,5.94],
  [53.56,15.83,21.49,5.43],[61,16.31,18.82,4.71],
];
const fingers = [0,1,2].map(i => facets(claw.map(([t,r,b,h])=>{
  const a=t+4.4*i, c=b-1.42*i, k=h+.37*i;
  const w = Math.max(.32, (c-r)*.57);
  return [polar(a,c-w,.38),polar(a-3.12,c-w,k-.83),polar(a-1.47,c-w*.51,k),
    polar(a,c-.25,k-.73),polar(a+1.54,c,k-2.39),polar(a+2.3,c-.62,.71-i*.4),polar(a,c-w,-.22)];
}),[.08,.16,.2,.12,.21,.15,.06],.47));
mount(blade,'Triple claw',zinc,[knuckle,...fingers],5);

const pits = [[-4.9,20.37,7.15],[-5.39,21.89,6.48],[-3.64,21.94,6.78]];
mount(blade,'Knuckle dimples',steel,pits.map(([x,z,h])=>lathe([[0,-.57],[.64,-.65],
  [.74,-.22],[.69,.04],[.53,.11],[.42,.03],[.34,-.12],[0,-.17]],18)
  .rotateX(.38).rotateZ(.11).translate(x,h,z)),5);
mount(blade,'Shadow skirt',stone,[fluted(5,[[0,.63],[.13,.72],[.26,.11],[.34,.12],
  [.39,1.75],[.54,1.87],[.56,.97],[.75,1.03],[.82,.72],[.92,.33]],(d)=>[
  [11.74,-3.25],[12.04,.91],[16.48+d,2.46],[18.53+d,1.46],[21.19+d,.94],
  [20.81+d,-2.54],[19.81+d,-3.87],[17.93,-4.42]], [.12,.1,.24,.21,.25,.26,.21,.19])]);
socket(blade,stone);
screws(blade,stone,3,.19,18.7,-3.64);
chipWell(blade,stone,gold,8.86,6.45);
metalGrips(blade,0,true);
const seat=addRatchet(ratchet,'5-60',smoke,resin('Smoke lock',0xa39492,.35));
ratchet.rotation.y=tau/10;
addBit(bit,'P',seat,0xe63418);
