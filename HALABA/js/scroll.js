// The hunting scroll. You roll it open yourself: pictures only, and the page beside it tells you about the one you chose
import { tr } from './lang.js';
import { HUNTS } from './hunts.js';
import { Sound } from './util.js';
const f=n=>n.toFixed(1);
function brush(P,W){                       // P points, W half-widths along the way
  const n=P.length,L=[],R=[],at=(i)=>P[Math.max(0,Math.min(n-1,i))];
  const S=Math.max(6,Math.min(14,8));
  const pos=t=>{const i=Math.min(n-2,Math.floor(t)),u=t-i,a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
    return [0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u))};
  const wid=t=>{const x=t/(n-1)*(W.length-1),i=Math.min(W.length-2,Math.floor(x)),u=x-i,s=u*u*(3-2*u);return W[i]*(1-s)+W[i+1]*s};
  const N=(n-1)*S;
  for(let k=0;k<=N;k++){const t=k/S,p=pos(t),a=pos(Math.max(0,t-.02)),b=pos(Math.min(n-1,t+.02));
    let x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;const w=wid(t);L.push([p[0]-y/l*w,p[1]+x/l*w]);R.unshift([p[0]+y/l*w,p[1]-x/l*w])}
  const w0=W[0],w1=W[W.length-1];
  return 'M'+L.map(p=>f(p[0])+' '+f(p[1])).join('L')+`A${f(w1)} ${f(w1)} 0 0 0 `+R.map(p=>f(p[0])+' '+f(p[1])).join('L')+`A${f(w0)} ${f(w0)} 0 0 0 ${f(L[0][0])} ${f(L[0][1])}Z`;
}
const I=(...s)=>`<path fill="#35200f" d="${s.map(a=>typeof a=='string'?a:brush(a[0],a[1])).join('')}"/>`;
const C=(c,...s)=>`<path fill="${c}" d="${s.map(a=>typeof a=='string'?a:brush(a[0],a[1])).join('')}"/>`;
const O=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
const T=(d,w=1.2,c='#f0dcae')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye=(x,y,r=1.8)=>`<path fill="#f0dcae" d="${O(x,y,r)}"/>`;
const RED='#a3261b';
// legs of a standing or running animal: [hip x, hip y, knee dx, knee dy, foot dx, foot dy, thickness]
const leg=(x,y,a,b,c,d,w)=>[[[x,y],[x+a,y+b],[x+c,y+d]],[w,w*.55,w*.32]];
const scales=(P,r=3)=>P.map(([x,y,a])=>{const c=Math.cos(a),s=Math.sin(a);return `M${f(x-s*r)} ${f(y+c*r)}Q${f(x+c*r*1.3)} ${f(y+s*r*1.3)} ${f(x+s*r)} ${f(y-c*r)}`}).join('');
const wing=(x,y,k,flip=1)=>[0,1,2,3,4,5].map(i=>[[[x,y],[x-flip*(8+i*3)*k,y-(26-i*3)*k],[x-flip*(20+i*7)*k,y-(40-i*9)*k]],[3.4*k,3.6*k,.4]]);
const A={
shadhavar:()=>I([[[-26,4],[-8,-2],[10,-1],[17,-6]],[8,9,9,7]],[[[14,-3],[22,-16],[25,-27]],[7,4.4,3.6]],[[[24,-28],[31,-26],[38,-22]],[4.6,3.6,1.7]],[[[22,-30],[15,-33]],[1.8,.4]],
  leg(-26,6,-5,14,-1,34,5.5),leg(-20,8,3,12,0,32,5),leg(12,4,2,16,0,35,4.6),leg(17,1,9,11,6,24,4.4),[[[-33,2],[-39,2],[-40,10]],[2.4,2,.3]],
  [[[25,-30],[21,-44],[8,-54],[-6,-52]],[2.2,2,1.4,.3]],[[[21,-43],[26,-51],[25,-58]],[1.4,1,.2]],[[[15,-50],[14,-57],[9,-60]],[1.3,.9,.2]],[[[17,-47],[9,-45],[4,-40]],[1.3,.9,.2]])
  +eye(27,-28.4,1.3)+T('M-20 -1q8 4 18 1M-14 6q8 3 16 0')+T('M-10 -58q-8 -5 -16 0t-16 0M-14 -49q-9 -4 -17 1t-15 0',1.3,RED)+C(RED,O(-46,-57,2),O(-50,-47,1.7)),
ghoul:()=>I([[[-6,-8],[2,-14],[4,4],[0,14]],[10,15,11,8]],[[[4,-24],[9,-31],[14,-34]],[5,8.5,6]],[[[8,-40],[2,-46],[-6,-44]],[2.6,2.4,.3]],[[[14,-41],[18,-49],[14,-55]],[2.2,1.8,.2]],
  [[[-2,12],[-9,26],[-3,38],[-8,50]],[6,4,2.6,2]],[[[5,12],[12,24],[8,37],[13,50]],[6,4,2.6,2]],[[[-12,50],[-3,50]],[2.6,2.6]],[[[9,50],[18,50]],[2.6,2.6]],
  [[[10,-14],[24,-6],[33,-18]],[5,3.2,2.2]],[[[-9,-14],[-24,-2],[-22,16]],[5,3.4,2.4]],
  [[[33,-17],[38,-25],[37,-31]],[1.6,1,.1]],[[[34,-17],[42,-22],[45,-27]],[1.6,1,.1]],[[[33,-19],[33,-28],[30,-33]],[1.6,1,.1]],
  [[[-22,15],[-27,22],[-26,29]],[1.6,1,.1]],[[[-22,15],[-20,24],[-17,29]],[1.6,1,.1]],[[[-22,15],[-23,25],[-22,31]],[1.6,1,.1]],
  [[[-2,-30],[-12,-22],[-14,-8]],[6,4,.3]])+C('#f0dcae',O(12,-35,1.8),O(18,-35,1.5),'M10 -29L12 -26L14 -29L16 -26L18 -29Z')+T('M-4 -8q6 3 12 0M-4 -2q6 3 12 0M-3 4q5 3 10 0'),
nasnas:()=>I([[[0,-20],[2,-6],[0,14]],[7,8,6]],[[[0,12],[6,26],[-3,38],[0,50]],[6,4.4,3,2.2]],[[[-3,50],[9,50]],[2.6,1.8]],[[[5,-18],[20,-24],[24,-40]],[3.8,2.6,2]],[[[24,-40],[28,-47]],[1.5,.2]],[[[24,-40],[21,-49]],[1.5,.2]],[[[24,-40],[32,-41]],[1.5,.2]],
  'M-1 -52A14 14 0 0 1 -1 -24Z')+eye(5,-39,2.6)+I(O(5.6,-39,1.1))+T('M0 -31q4 1 7 -2',1.3)+T('M-3 -52V-22M-7 -14V12',1.4,'#35200f')+`<g opacity=".45" transform="translate(-34 14) scale(.55)">${I([[[0,-20],[2,-6],[0,14]],[7,8,6]],[[[0,12],[6,26],[-3,38],[0,50]],[6,4.4,3,2.2]],[[[-3,50],[9,50]],[2.6,1.8]],[[[5,-18],[20,-10],[26,-22]],[3.8,2.6,2]],'M-1 -52A14 14 0 0 1 -1 -24Z')}</g>`+T('M-4 57q6 -4 12 0M16 55q4 -3 8 0',1.3,'#35200f'),
palis:()=>I([[[-34,22],[-22,8],[-4,10],[10,18]],[7,10,9,8]],[[[8,18],[18,18],[24,22]],[9,9,6]],[[[-34,22],[-42,30],[-28,36]],[6,4,2]],[[[-28,36],[-18,38]],[2.4,1.6]],[[[2,20],[-2,32],[10,38]],[4,3,2]],[[[10,38],[18,38]],[2,1]],[[[12,10],[8,-2],[13,-8]],[3,2.4,.3]],
  'M34 36L62 36Q66 20 60 6L50 6Q53 22 44 25Q34 28 34 36Z')+C(RED,[[[26,24],[33,31],[38,26],[44,29]],[2.6,2.2,1.8,.5]])+eye(20,14,2.4)+I(O(21,14.6,1))+T('M37 31h4M42 29h4',1)+T('M-26 6q8 -3 16 1M-24 12q8 -3 15 1')+T('M50 -18l6 -8M60 -14l9 -6M40 -16v-9',1.2,'#35200f'),
hare:()=>I([[[-22,20],[-10,6],[8,8],[16,4]],[11,15,12,8]],[[[14,2],[23,-6],[32,-3]],[7,8.5,4.5]],[[[18,-10],[9,-26],[0,-36]],[2.6,4.4,.8]],[[[22,-12],[17,-30],[12,-44]],[2.6,4.2,.8]],
  [[[27,-11],[31,-28],[36,-50]],[3,2,.2]],[[[-18,22],[-22,34],[-4,37]],[8,4,2.4]],[[[12,16],[16,28],[22,36]],[4.6,3,2]],[[[6,18],[8,30],[12,37]],[4.4,3,2]],O(-34,18,5))
  +eye(27,-7,2)+T('M27.5 -17l5 -2M28.6 -23l4.6 -2M30 -29l4 -2M31.4 -35l3.2 -1.6',1.3)+T('M-16 6q10 -7 20 0M36 -1l10 -2M36 1l10 2',1),
hyena:()=>I([[[-30,8],[-12,-2],[6,-10],[16,-14]],[8,11,13,9]],[[[14,-12],[26,-12],[37,-4]],[9,8.5,4.4]],[[[20,-20],[17,-30]],[3.4,1.4]],[[[27,-19],[27,-28]],[3,1.2]],
  leg(-30,10,-6,14,0,30,6),leg(-23,10,3,12,2,30,5),leg(6,2,1,18,-1,37,5.4),leg(13,-2,5,18,4,41,5),[[[-37,6],[-46,10],[-47,24]],[3,4,.5]],
  ...[-22,-14,-6,2,10].map((x,i)=>[[[x,-6-i*2.6],[x-5,-18-i*3]],[3,.3]]))+eye(27,-13,2.2)+T('M-26 2v11M-18 -2v14M-9 -4v14M0 -8v14',1.7)+C('#f0dcae','M30 -2L32 3L34 -1L36 3L38 -2Z')+T('M44 -22q6 5 0 10t0 10M52 -26q7 7 0 14t0 14',1.3,RED),
zoureg:()=>`<g>${I([[[-52,30],[-38,20],[-28,28]],[.4,4,5.4]],[[[24,22],[34,2],[18,-12],[30,-30],[40,-32]],[5.4,5.4,5.2,5,3.6]],[[[38,-33],[48,-30]],[4.6,2]])}<path d="M-30 44L-26 10L-12 -4L8 2L24 14L30 44Z" fill="#8d6a3f" stroke="#35200f" stroke-width="2"/>`+T('M-12 -4L-6 16L-16 44M8 2L4 22L14 44M-26 10L-6 16L4 22L24 14',1.3,'#35200f')+`</g>`+eye(42,-34,1.5)+T('M50 -29l7 -1M57 -30l4 -3M57 -30l4 2',1.2,RED)+T('M30 14l6 3M31 6l6 1M26 -4l4 -4M21 -12l7 1M24 -22l6 3M-46 23l4 6M-38 18v7',1.1)+T('M34 24l7 -3M34 30l9 0M-34 20l-4 -8',1.4,'#35200f'),
flying:()=>I([[[-30,34],[-14,24],[-22,8],[-4,0],[2,-16],[12,-24]],[.3,3,4.4,4.8,4.2,3.6]],[[[11,-24],[22,-26]],[4.4,1.6]],...wing(-4,-2,.95),[[[-2,-3],[14,-6],[30,-20]],[3,4,.3]],[[[-2,-1],[16,2],[34,-8]],[3,4,.3]],[[[-2,1],[14,8],[32,6]],[3,3.6,.3]])
  +eye(15,-26,1.3)+T('M23 -26l5 1M28 -25l3 -2M28 -25l3 2',1.1,RED)+T('M-20 14l6 -4M-13 7l3 6M-2 -2l5 4',1)+`<g transform="translate(26 36)">${I([[[0,18],[-2,6],[-8,-4]],[3,2,.5]],[[[-1,8],[6,-2],[10,-6]],[2,1.4,.4]],O(-9,-6,5),O(-2,-9,5),O(10,-8,5.4),O(5,-13,4))}</g>`,
amphis:()=>I([[[-22,-28],[-34,-10],[-16,8],[-24,28],[0,38],[22,28],[14,8],[34,-10],[22,-28]],[4.6,5.6,6.6,7.4,7.8,7.4,6.6,5.6,4.6]],[[[-22,-28],[-12,-34],[-4,-30]],[5.4,6,2]],[[[22,-28],[12,-34],[4,-30]],[5.4,6,2]])
  +eye(-13,-36,1.7)+eye(13,-36,1.7)+T('M-3 -29l2 5M3 -29l-2 5',1.3,RED)+T('M-37 -14l8 2M-32 -3l7 -4M-22 6l4 -6M-22 16l7 0M-30 26l9 -1M-18 38l4 -8M-6 44l1 -9M6 44l-1 -9M18 38l-4 -8M30 26l-9 -1M22 16l-7 0M22 6l-4 -6M32 -3l-7 -4M37 -14l-8 2',1.5),
rukh:()=>I([[[-24,18],[-6,6],[10,0],[18,-10]],[3,9,8,5]],[[[17,-10],[24,-15],[29,-13]],[6,6,3.4]],[[[29,-15],[38,-12],[37,-5]],[3,2.4,.2]],...wing(2,-2,1.2),...[0,1,2,3,4].map(i=>[[[8,0],[24+i*2,-20+i*6],[34+i*5,-46+i*13]],[4,4.4,.4]]),
  [[[-22,18],[-40,24],[-54,20]],[4,5,.4]],[[[-22,18],[-40,30],[-52,32]],[4,4.6,.4]],[[[-20,19],[-34,36],[-44,42]],[4,4,.4]],[[[0,12],[2,24],[-4,30]],[3,2,.4]],[[[6,10],[10,22],[14,28]],[3,2,.4]],[[[2,24],[6,30]],[1.8,.3]],[[[10,22],[7,28]],[1.8,.3]])+eye(25,-16,1.6)+T('M-12 10q6 4 12 -1M-6 5q6 4 12 -1')+T('M20 48h9v-8h5v-6h6v6h5v8h12',1.4,'#35200f'),
karkadann:()=>I([[[-34,2],[-14,-8],[8,-7],[20,-2]],[13,18,18,14]],[[[18,-4],[32,2],[46,9]],[13,10,6.4]],[[[42,4],[50,-14],[47,-44]],[5,3.6,.2]],[[[28,-7],[23,-19]],[3.4,.8]],
  leg(-36,6,-4,18,-2,36,8.5),leg(-24,10,2,14,0,33,8),leg(8,8,1,16,0,34,8),leg(19,6,4,18,4,37,7.6),[[[-46,-2],[-54,4],[-52,18]],[2.6,2,1.6]],O(-52,20,3))
  +eye(36,1,1.7)+T('M-22 -18q-8 14 0 30M4 -22q10 14 2 32M-20 -4h20M-18 6h20M44 -2q3 2 6 1M45 -9q3 2 5 1',1.4)+I([[[-6,-32],[2,-34],[9,-32]],[1,3.4,1.6]],[[[1,-34],[-4,-42]],[2,.2]],O(10,-34,2.4))+T('M12.6 -34l3 1',1.2,RED),
dulhath:()=>I([[[-20,4],[-6,-2],[8,0],[14,-4]],[7,14,12,5]],[[[12,-3],[24,-14],[20,-32],[27,-42]],[5,2.8,2.2,2.6]],[[[26,-43],[36,-41]],[4,1.2]],[[[-2,10],[8,24],[-4,38],[2,54]],[6,3.2,2,1.6]],[[[4,10],[18,20],[16,34],[28,42]],[5.4,3,1.8,1.4]],[[[0,54],[11,54]],[2,.8]],[[[27,42],[35,37]],[1.8,.6]],
  [[[-20,0],[-34,-4],[-44,4]],[7,7,.6]],[[[-20,6],[-36,8],[-44,18]],[7,6,.6]],[[[-4,-10],[-6,-24],[-3,-36]],[7,8,5]],[[[-3,-42],[-1,-47]],[6,5]],[[[-8,-46],[4,-49]],[3,3.6]],[[[2,-30],[12,-24],[22,-27]],[3,2.2,1.6]],[[[-6,-30],[-18,-38],[-26,-50]],[3,2.2,1.6]],[[[-46,-34],[-28,-52],[-8,-66]],[.8,1,.8]],[[[-9,-66],[-2,-72]],[2.4,.1]])
  +eye(29,-43.6,1.3)+eye(1,-43,1.5)+T('M-14 -6q4 10 14 12M-20 0q4 8 12 10M2 -8q4 6 8 6')+T('M-9 -39q6 3 11 0',2,RED),
duwais:()=>I('M-4 -34C-20 -30 -16 -10 -22 10S-32 44 -34 52Q-4 58 30 52C26 40 18 22 15 6S14 -30 4 -34Z',[[[0,-46],[1,-41],[0,-34]],[9,9,5]],[[[-9,-46],[-15,-28],[-24,-10],[-20,4]],[5,7,6,.6]],[[[10,-18],[24,-14],[31,-24]],[5,3.6,2.6]],[[[-13,-16],[-26,-6],[-34,-14]],[5,3.6,2.6]],
  [[[31,-24],[42,-38],[36,-54],[22,-54]],[2.2,3,2.4,.1]],[[[-34,-14],[-48,-24],[-46,-42],[-34,-46]],[2.2,3,2.4,.1]])+C('#f0dcae','M-5 -48Q2 -55 8 -48L7 -41Q2 -36 -3 -41Z')+I(O(-.6,-46,1.3),O(5,-46,1.3))+T('M0 -41q2 1.6 4 0',1.2,RED)+T('M-18 12q16 6 34 0M-23 26q22 7 44 0M-28 40q28 8 54 0',1.5)+C(RED,O(2,-29,2.2),O(-4,-31,1.5),O(8,-31,1.5)),
himar:()=>`<path d="${O(4,-22,33)}" fill="none" stroke="${RED}" stroke-width="2"/>`+T([...Array(16)].map((_,i)=>{const a=i*Math.PI/8;return `M${f(4+Math.cos(a)*37)} ${f(-22+Math.sin(a)*37)}L${f(4+Math.cos(a)*(i%2?43:48))} ${f(-22+Math.sin(a)*(i%2?43:48))}`}).join(''),2,RED)+
  I([[[-10,0],[2,-6],[6,6],[2,18]],[9,15,12,9]],[[[4,-16],[10,-30],[22,-28],[32,-20]],[8,9,7.4,5]],[[[4,-34],[-4,-50],[-6,-62]],[3,4.4,.8]],[[[11,-37],[10,-54],[14,-66]],[3,4.4,.8]],[[[-2,16],[-8,30],[-4,44],[-8,54]],[7,4.6,3,2.4]],[[[7,16],[14,30],[11,44],[15,54]],[7,4.6,3,2.4]],[[[-12,54],[-3,54]],[2.8,2.8]],[[[11,54],[20,54]],[2.8,2.8]],
  [[[-8,-6],[-22,4],[-20,22]],[5.4,4,3]],[[[12,-4],[26,4],[36,-4]],[5.4,4,3]],[[[-8,8],[-22,28],[-30,30],[-34,42]],[1.8,1.6,1.4,.4]],...[0,1,2,3].map(i=>[[[2-i*4,-28+i*7],[-9-i*4,-32+i*7]],[3,.2]]))+eye(17,-31,2.2)+I(O(17.6,-31,1))+T('M29 -16q-5 2 -9 0M31 -23h2',1.3)+T('M-4 -2q6 4 14 0M-4 5q6 4 13 0'),
anqa:()=>I([[[-10,8],[2,0],[8,-10]],[5,9,6]],[[[8,-10],[18,-26],[12,-38],[20,-46]],[5.6,3.4,3,3.4]],[[[20,-47],[31,-45]],[4.2,.6]],...[0,1,2].map(i=>[[[18,-50],[14-i*5,-60+i*3],[8-i*7,-66+i*6]],[1.4,1,1.7]]),...wing(0,-2,1.25),...[0,1,2,3,4].map(i=>[[[6,-4],[26+i*3,-14+i*6],[42+i*3,-34+i*13]],[3.6,4.4,.4]]))
  +C(RED,...[0,1,2,3].map(i=>[[[-10,10],[-26+i*8,26+i*3],[-50+i*16,30+i*7],[-56+i*18,50-i*1]],[3.4,3,2.6,.3]]))+eye(23,-48,1.4)+T('M13 -20l7 -2M14 -28l6 0M11 -35l6 -1',1.6)+T('M-6 6q8 3 13 -5'),
};
// Al-Tinnin: one long body coiled round itself, drawn at double size
const tin=()=>{const P=[],W=[];for(let i=0;i<=34;i++){const u=i/34,a=-1.1+u*Math.PI*3.15,r=26+62*(1-u);P.push([Math.cos(a)*r*1.42-4,Math.sin(a)*r+4]);W.push(1+13.5*Math.sin(Math.min(1,u*1.25)*Math.PI*.5)*(.55+.45*u))}
  P.reverse();W.reverse();return [P,W]};
A.tinnin1=()=>{const [P0,W0]=tin(),P=P0.slice(),W=W0.slice();
  // head rises out of the coil
  P.unshift([10,-62],[-14,-40],[-20,-12]);W.unshift(9,11,13);
  let spikes='',sc='';for(let i=4;i<P.length-2;i++){const [x,y]=P[i],[a,b]=P[i-1],[c,d]=P[i+1],l=Math.hypot(c-a,d-b)||1,nx=(d-b)/l,ny=-(c-a)/l,w=W[i],s=(nx*x+ny*y>0)?1:-1;
    spikes+=brush([[x+nx*s*w*.7,y+ny*s*w*.7],[x+nx*s*(w+7+w*.3)-(c-a)/l*-4,y+ny*s*(w+7+w*.3)]],[Math.max(1,w*.34),.2]);
    if(i<P.length-7)for(const q of[-.45,.1,.6]){const px=x-nx*s*w*q,py=y-ny*s*w*q,an=Math.atan2(d-b,c-a);sc+=scales([[px,py,an]],w*.27)}}
  // back coils first with a paper edge so they separate
  const seg=(a,b)=>{const p=P.slice(a,b),w=W.slice(a,b);return `<path d="${brush(p,w)}" fill="#35200f" stroke="#ecd6a5" stroke-width="2.4"/>`};
  let out=I(spikes);for(let e=P.length;e>1;e-=6)out+=seg(Math.max(0,e-8),e);out+=I(...[]);
  // hide the seams, then scales
  out+=`<path d="${brush(P.slice(0,8),W.slice(0,8))}" fill="#35200f"/>`+T(sc,1.1);
  return out+I([[[6,-60],[24,-72],[44,-66],[62,-60]],[12,14,10,5]],[[[22,-58],[38,-52],[54,-46]],[7,5,2]],[[[12,-78],[-2,-94],[-22,-98]],[5,3.6,.3]],[[[22,-82],[14,-100],[-2,-112]],[4.6,3.2,.3]],[[[4,-66],[-12,-70],[-24,-64]],[4,3,.3]])
   +C('#f0dcae','M34 -57L37 -51L40 -57L43 -51L46 -56L49 -50L52 -55Z')+C(RED,O(33,-72,3.6))+C('#f0dcae',O(34,-72,1.3))+T('M58 -64l2 -1',1.6)+C(RED,[[[52,-50],[66,-46],[76,-54],[92,-48]],[2,3.4,3,.3]],[[[58,-48],[72,-38],[88,-38]],[2,2.6,.3]])};

Object.assign(A,{
hama:()=>I([[[0,-22],[0,-2],[0,24]],[15,19,8]],[[[-11,-30],[-15,-41]],[3.4,.3]],[[[11,-30],[15,-41]],[3.4,.3]],[[[-14,-12],[-24,8],[-14,30]],[6,8,.6]],[[[14,-12],[24,8],[14,30]],[6,8,.6]],[[[-4,26],[-6,36]],[2,1]],[[[4,26],[6,36]],[2,1]],[[[-40,38],[0,35],[42,40]],[1.4,2.6,1]])+C('#f0dcae',O(-7,-20,6.6),O(7,-20,6.6))+I(O(-6,-20,3),O(6,-20,3))+C('#c98a2e','M-3 -13L3 -13L0 -5Z')+T('M-8 2q8 5 16 0M-8 9q8 5 16 0M-7 16q7 5 14 0')+C(RED,'M0 44q-4 6 0 9q4 -3 0 -9Z','M10 48q-3 4 0 6q3 -2 0 -6Z'),
brass:()=>I([[[-24,8],[-6,2],[12,2],[20,-4]],[9,11,10,7]],[[[18,-2],[28,-20],[34,-30]],[7,4.6,4]],[[[34,-31],[42,-26],[48,-20]],[4.6,3.6,2.2]],[[[32,-36],[31,-43]],[1.8,.2]],leg(-25,10,-8,12,-4,30,5),leg(-18,13,4,10,2,29,4.4),leg(14,6,14,4,12,20,4.6),leg(18,2,18,-4,24,8,4),[[[-32,4],[-42,8],[-45,24]],[3,3.4,.4]],[[[-3,-4],[-2,-18],[1,-28]],[6,7,5]],O(2,-36,6),[[[2,-42],[2,-50]],[2.4,.2]],[[[3,-24],[18,-26],[34,-44]],[3,2.4,1.6]],[[[30,-38],[44,-56]],[.8,.8]],'M42 -54L49 -62L47 -52Z',[[[-3,-4],[6,6],[3,18]],[4.4,3.4,2]])+eye(39,-29,1.3)+T('M-20 4q7 5 14 2M-6 6q8 4 16 1M-6 -20q5 3 11 1M-5 -13q5 3 10 1')+T('M-32 44h64M-22 49h44',2,'#35200f')+C(RED,O(-1,2,2.4)),
jarrara:()=>I([[[-18,14],[-4,8],[10,12]],[7,11,8]],[[[-20,14],[-34,6],[-38,-12],[-28,-28],[-12,-32]],[6.4,5.6,5,4.4,3]],'M-13 -35Q-2 -34 2 -23Q-6 -28 -14 -28Z',[[[12,10],[24,0],[34,2]],[3,2.6,3]],[[[12,16],[26,18],[36,12]],[3,2.6,3]],[[[34,2],[44,-8],[50,-4]],[4,4,.3]],[[[34,4],[46,2],[51,3]],[3,2,.3]],[[[36,12],[47,8],[52,13]],[4,3.6,.3]],[[[36,14],[46,18],[52,17]],[3,2,.3]],...[-12,-5,2,8].map((x,i)=>[[[x,16],[x-4+i*2,26],[x-10+i*5,34]],[1.8,1.5,.3]]))+eye(12,8,1.5)+T('M-14 8v11M-7 5v14M0 4v15M-39 -2l8 -2M-37 -14l8 2M-29 -24l5 6',1.3)+T('M-56 40Q-40 34 -28 41T0 41T30 38',2,'#35200f'),
queen:()=>I('M-9 -26Q-13 -6 -8 6L8 6Q13 -6 9 -26Z',O(0,-36,8),[[[-6,-38],[-13,-22],[-12,-8]],[4,4.4,.5]],[[[6,-38],[13,-22],[12,-8]],[4,4.4,.5]],[[[-8,-22],[-20,-12],[-26,-26]],[3,2.4,1.6]],[[[8,-22],[20,-12],[26,-26]],[3,2.4,1.6]],[[[0,2],[4,20],[-16,24],[-30,32],[-10,44],[20,42],[38,30],[44,12]],[8.4,8.6,8,7.4,6.8,5.6,4,.4]],'M-9 -42L-12 -52L-5 -47L0 -56L5 -47L12 -52L9 -42Z')+C('#f0dcae','M-5 -38Q0 -44 5 -38L4.4 -33Q0 -29 -4.4 -33Z')+I(O(-2,-36.4,1),O(2.4,-36.4,1))+C(RED,O(0,-50,1.8))+T('M-3 14q6 4 11 0M-12 20q4 6 8 10M-24 25q4 5 8 9M-12 38q0 6 2 11M4 38q0 5 1 9M20 36q2 4 3 8',1.4)+C(RED,[[[-26,-28],[-30,-38],[-24,-44]],[1.2,1,.2]],[[[26,-28],[30,-38],[24,-44]],[1.2,1,.2]]),
tinnin:()=>{const H=(x,y,s,a)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">`+I([[[-4,2],[10,-4],[26,2],[38,6]],[8,10,7,3.4]],[[[8,6],[22,12],[34,14]],[5,3.6,1.2]],[[[2,-6],[-8,-20],[-20,-24]],[3.6,2.6,.3]],[[[10,-10],[6,-24],[-4,-34]],[3,2.2,.3]])+C('#f0dcae','M20 8L22 12L24 8L26 12L28 8L30 12L32 9Z')+C(RED,O(16,-3,2.6))+'</g>',N=[[-2,60,-50,28,-96,-8,-92,-52],[-2,60,-30,10,-58,-40,-44,-84],[0,62,-10,20,10,-40,-2,-94],[2,60,30,14,62,-34,48,-82],[2,60,54,30,100,-6,94,-50]];let o='';for(const i of [0,4,1,3,2]){const n=N[i],p=[[n[0],n[1]],[n[2],n[3]],[n[4],n[5]],[n[6],n[7]]],l=n[6]>=0?1:-1;o+=`<path d="${brush(p,[17,14,10,8])}" fill="#35200f" stroke="#ecd6a5" stroke-width="2"/>`;let sc='';for(let k=1;k<9;k++){const t=k/9,u=1-t,q=j=>u*u*p[0][j]+2*u*t*(p[1][j]*.55+p[2][j]*.45)+t*t*p[3][j];sc+=`M${f(q(0)-4)} ${f(q(1))}q4 4 8 0`}o+=T(sc,1.1);o+=l>0?H(n[6],n[7],.92,-8):`<g transform="translate(${n[6]} ${n[7]}) scale(-1 1)">${H(0,0,.92,-8)}</g>`}return `<g transform="translate(0 6)">${o}${I([[[-84,78],[-44,60],[0,52],[44,60],[84,78]],[1,17,24,17,1]],...[-36,-18,0,18,36].map(x=>[[[x,46],[x+1,30]],[4,.3]]))}${T('M-50 66q10 7 20 0t20 0t20 0t20 0t20 0M-30 56q10 7 20 0t20 0t20 0',1.3)}${T('M-96 84q12 -8 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0',2.4,RED)}</g>`}
});

const L=[[150,165],[120,288],[122,412],[150,534],[208,650],[290,756],[388,846]], pos=[[600,322,1],[322,214],[366,536],[600,672],[834,536],[878,214],...L,...L.map(p=>[1200-p[0],p[1]])];
const $ = id => document.getElementById(id); let X = null, w = null, cur = 6, k = 0, to = 0, drag = null, raf = 0, last = 0, stampT = 0;
const seen = h => w.open(h) || !!w.S.done[h.id] || !!w.S.got[h.id] || w.did(h.id);
const crescent=m=>{const p=[[178,62],...L.map(q=>q.slice()),[478,928]],q=p.map(q=>m?[1200-q[0],q[1]]:q);return `<path d="${brush(q,[8,56,66,68,68,66,60,48,3])}" fill="#c99f5a" fill-opacity=".34" stroke="#35200f" stroke-width="3"/><path d="${brush(q,[2,48,58,60,60,58,52,40,1])}" fill="none" stroke="#a3261b" stroke-width="1.4"/>`};
const star=(x,y,r,k=8,q=.8)=>'M'+[...Array(k*2)].map((_,i)=>{const a=i*Math.PI/k-Math.PI/2,s=i%2?r*q:r;return f(x+Math.cos(a)*s)+' '+f(y+Math.sin(a)*s)}).join('L')+'Z';
const seal=(x,y,t,c,s)=>`<g transform="translate(${x} ${y}) rotate(-12) scale(${s})"><rect x="-44" y="-22" width="88" height="42" rx="7" fill="#f3e2b8" fill-opacity=".82" stroke="${c}" stroke-width="4"/><text y="12" text-anchor="middle" font-family="Rakkas" font-size="34" fill="${c}">${t}</text></g>`;
function draw(){
  let o=`<defs><filter id="scf" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".012 .4" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .17  0 0 0 0 .05  .5 0 0 0 -.17"/></filter><radialGradient id="scm"><stop offset=".55" stop-color="#f5e6bf"/><stop offset="1" stop-color="#dcbd80"/></radialGradient></defs><rect width="1200" height="1010" filter="url(#scf)" opacity=".55"/><rect x="34" y="26" width="1132" height="958" fill="none" stroke="#35200f" stroke-width="2.5"/><rect x="43" y="35" width="1114" height="940" fill="none" stroke="#a3261b" stroke-width="1.2"/>`;
  o+=[1,2,3,4,5].map(i=>`<path d="M${pos[i][0]} ${pos[i][1]}L600 322" stroke="${i==3?'#a3261b':'#35200f'}" stroke-width="${i==3?5:2.4}" stroke-dasharray="${i==3?'14 8':'2 9'}" stroke-linecap="round"/>`).join('')+crescent(0)+crescent(1)+`<path d="${star(600,905,30,8,.62)}" fill="#a3261b"/><path d="${star(600,905,15,8,.62)}" fill="#e6cd9c"/><path d="M500 905h54M646 905h54" stroke="#35200f" stroke-width="2.4"/>`;
  for (let i = 0; i < Math.min(24, w.S.fan); i++) o += `<g transform="translate(${70 + i * 46} 968)" fill="#a3261b" opacity=".75"><path d="M-3.5 -9h7l2.5 4v8l-2.5 4h-7l-2.5 -4v-8Z"/><path d="M-1 -14h2v5h-2Z"/></g>`; // one lantern for every time he brought you back
  HUNTS.forEach((h,i)=>{const [x,y]=pos[i],big=i==0,r=big?150:i<6?78:46,s=seen(h),v=big?1.18:i<6?.98:.7,dn=w.did(h.id);
    const ring=big?`<path d="${star(x,y,176,12,.9)}" fill="#c99f5a" stroke="#35200f" stroke-width="3"/><path d="${O(x,y,152)}" fill="url(#scm)" stroke="#a3261b" stroke-width="3"/>`:i<6?`<path d="${star(x,y,92,8,.87)}" fill="#c99f5a" stroke="#35200f" stroke-width="2.6"/><path d="${O(x,y,77)}" fill="url(#scm)" stroke="#35200f" stroke-width="2.2"/>`:`<path d="${O(x,y,46)}" fill="url(#scm)" stroke="#35200f" stroke-width="2.6"/>`;
    const inside=s?`<g transform="translate(${x} ${y+(big?8:0)}) scale(${v})">${A[h.id]()}</g>`:`<path d="${O(x,y,r-8)}" fill="#35200f" opacity=".14"/><text x="${x}" y="${y+(big?26:i<6?16:10)}" text-anchor="middle" font-family="Rakkas" font-size="${big?88:i<6?52:32}" fill="#35200f" opacity=".72">???</text>`;
    const mark=dn?seal(x,y+r*.62,h.id=='shadhavar'?'رُفِض':'هُزِم',h.id=='shadhavar'?'#1f6a5a':'#a3261b',big?1.7:i<6?1:.72):w.S.track==h.id?`<path d="${O(x,y,r+4)}" fill="none" stroke="#1b7f86" stroke-width="5" stroke-dasharray="10 8"/>`:'';
    o+=`<g class="scm${i==cur?' on':''}" data-i="${i}" style="transition-delay:${big?0:i<6?.12+i*.05:.42+((i-6)%7)*.06}s"><path class="halo" d="${big?star(x,y,190,12,.92):O(x,y,i<6?100:56)}" fill="none" stroke="#a3261b" stroke-width="${big?9:7}"/><g class="scb">${ring}${inside}${mark}</g></g>`});
  $('scmap').innerHTML=o;
}
function pick(i,quiet){
  cur=i;const h=HUNTS[i],s=seen(h),S=w.S;$('scmap').querySelectorAll('.scm').forEach((e,j)=>e.classList.toggle('on',j==i));const P=$('scpage');P.classList.remove('turn');void P.offsetWidth;P.classList.add('turn');if(!quiet)Sound.play('ui');
  $('scpic').setAttribute('viewBox',i==0&&s?'-140 -140 280 240':'-85 -66 170 128');$('scpic').innerHTML=s?A[h.id]():`<text y="22" text-anchor="middle" font-family="Rakkas" font-size="62" fill="#35200f" opacity=".6">???</text>`;$('scname').textContent=s?h.n:'???';$('scar').textContent=s?h.a:'';
  const me=h.id=='shadhavar',did=w.did(h.id),held=w.held(h.id),R=s?(me&&(did||held)?[['What happened','You raised your sword and it began to play. You could not do it.'],['Reward','Nothing. It stays with you now, singing softly.']]:[['Where to find it',h.w],['How to beat it',h.h],['Proof',h.proof],...(me?[]:[['Reward',h.pay.toLocaleString('en')+' dirhams']])]):[['To unlock',h.un]];
  $('scinfo').replaceChildren(...R.flatMap(([a,b])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=a;d.textContent=b;return[t,d]}));
  const st=did&&(me?'رُفِض':'هُزِم');$('scst').hidden=!st;$('scst').textContent=st||'';$('scst').style.color=$('scst').style.borderColor=me?'#1f6a5a':'';const g=$('scgo');g.hidden=!s||!!did;g.disabled=false;
  if(me&&held){g.textContent='Refuse it';g.onclick=()=>{w.refuse();draw();pick(cur,1);slam();};}
  else if(held){g.textContent='Bring the proof to Abu Saif';g.onclick=()=>{w.choose(h.id);draw();pick(cur);};}
  else{g.textContent=S.track==h.id?'You are looking for it':'Look for it';g.onclick=()=>{w.choose(S.track==h.id?'':h.id);draw();pick(cur);};}
}
const slam=()=>{const e=$('scst');if(!e)return;e.classList.remove('slam');void e.offsetWidth;e.classList.add('slam');Sound.play('heavy');};
function put(v){k=Math.max(0,Math.min(1,v));const e=$('scroll2');e.style.setProperty('--o',k.toFixed(4));e.classList.toggle('open',k>.86);e.classList.toggle('shut',k<.06);}
function step(t){raf=0;const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(!w)return;if(!drag&&k!==to){const d=to-k;put(Math.abs(d)<.004?to:k+d*Math.min(1,dt*6.5));if(k===to&&to===0&&w)close();}if(w)raf=requestAnimationFrame(step);}
const rustle=()=>{Sound.hiss?.(.5,2600,.09,'highpass');Sound.hiss?.(.7,900,.07);};
export function open(who, id, paid){if(w)return;w=who;X.pause(true);X.show('scr');cur=Math.max(0,HUNTS.findIndex(h=>h.id===(id||w.S.track||'shadhavar')));draw();pick(cur,1);put(0);to=id?1:0;rustle();if(paid)setTimeout(()=>w&&slam(),1100);last=performance.now();raf=requestAnimationFrame(step);}
export const refresh=()=>{if(w){draw();pick(cur,1);}};
export function close(quiet){if(!w)return;w=null;cancelAnimationFrame(raf);if(!quiet){rustle();}X.pause(false);X.show(null);}
export const isOpen=()=>!!w;
// Keyboard and controller: arrows move between the pictures
export function key(code){if(!w)return false;if(to===0){if(['Enter','Space','KeyE','KeyV','ArrowUp','ArrowRight','ArrowLeft'].includes(code)){to=1;rustle();return true;}if(['Escape','KeyP'].includes(code)){close();return true;}return false;}const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]}[code];if(d){let b=-1,s=1e9;pos.forEach((p,i)=>{const x=p[0]-pos[cur][0],y=p[1]-pos[cur][1],a=x*d[0]+y*d[1],c=Math.abs(x*d[1])+Math.abs(y*d[0]);if(i!=cur&&a>8){const q=a+c*2;if(q<s){s=q;b=i}}});if(b>=0)pick(b);return true;}if(['Escape','KeyP','KeyE','KeyV'].includes(code)){to=0;rustle();return true;}if(['Enter','Space'].includes(code)){if(!$('scgo').hidden)$('scgo').click();return true;}return false;}
export function init(c){X=c;const e=$('scroll2'),half=()=>Math.max(120,e.getBoundingClientRect().width/2-20);
  $('scmap').addEventListener('click',v=>{const m=v.target.closest('.scm');if(m&&k>.86)pick(+m.dataset.i);});$('scx').onclick=()=>{to=0;rustle();};
  e.addEventListener('pointerdown',v=>{const roll=v.target.closest('.roll');if(!roll&&k>.86)return;const s=v.target.closest('.roll.l')?-1:v.target.closest('.roll.r')?1:0;drag={x:v.clientX,k,s,m:0};try{e.setPointerCapture?.(v.pointerId);}catch(_){}v.preventDefault();});
  e.addEventListener('pointermove',v=>{if(!drag)return;const dx=v.clientX-drag.x;drag.m=Math.max(drag.m,Math.abs(dx));const s=drag.s||(v.clientX>innerWidth/2?1:-1);put(drag.k+dx*s/half());if(Math.random()<.05)Sound.hiss?.(.08,2400,.03,'highpass');});
  const up=()=>{if(!drag)return;to=drag.m<6?1:k>drag.k?(k>.2?1:0):(k<.8?0:1);if(to!==k)rustle();drag=null;};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);
}
export const art = A;
