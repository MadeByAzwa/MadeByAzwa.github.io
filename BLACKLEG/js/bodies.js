// The crew's bodies: sculpted by us, painted per point, and moved by a skeleton
import * as THREE from 'three';
let mat = null;
// Paint has a grain that depends on what it is painted on: skin, wool, linen, leather, metal, hair, eyes or knitting
export function paint() {
  if (mat) return mat; mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .55, side: 2 }); mat.name = 'painted';
  mat.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying float vK;varying vec3 vR;varying vec3 vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vR=position;vRn=normal;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying float vK;varying vec3 vR;varying vec3 vRn;
float h3(vec3 p){p=fract(p*.3183+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grain(vec3 p){float k=floor(vK+.5);vec3 a=abs(vRn);vec2 u=a.z>a.x&&a.z>a.y?p.xy:a.x>a.y?p.zy:p.xz;
if(k<.5)return .2+n3(p*620.)*.16+n3(p*260.)*.16; // skin
if(k<2.5){float s=k<1.5?620.:900.;return (sin(u.x*s)*sin(u.y*s))*.22+n3(p*vec3(340.,120.,340.))*.5+n3(p*90.)*.35;} // cloth
if(k<3.5)return n3(p*300.)*.6+smoothstep(.45,.6,n3(p*110.))*.35; // leather
if(k<4.5)return n3(p*240.)*.3;
if(k<5.5)return n3(p*vec3(900.,45.,900.))*.95; // hair
if(k<6.5)return 0.;return n3(p*500.)*.5;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float far_=length(vViewPosition),near_=1.-smoothstep(3.,9.,far_),gr=grain(vR);
float br=n3(vR*vec3(38.,15.,38.)+7.)*.6+n3(vR*vec3(95.,40.,95.))*.4;diffuseColor.rgb*=.86+.28*smoothstep(.3,.7,br);diffuseColor.rgb*=mix(1.,.8+.4*gr,near_*(vK>5.5&&vK<6.5?0.:.75));`)
      .replace('#include <roughnessmap_fragment>', `float k_=floor(vK+.5);float roughnessFactor=k_<.5?.62:k_<2.5?.95:k_<3.5?.52:k_<4.5?.34:k_<5.5?.78:k_<6.5?.08:.98;roughnessFactor=clamp(roughnessFactor+(gr-.4)*.2,.05,1.);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=k_>3.5&&k_<4.5?.8:0.;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float e=dFdx(gr),g=dFdy(gr);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);float amt=(k_<.5?.0011:k_<2.5?.0016:k_<3.5?.0014:k_<4.5?.0006:k_<5.5?.0022:k_<6.5?0.:.003)*near_;vec3 gd=sign(det)*(e*r1+g*r2)*amt;normal=normalize(abs(det)*normal-gd);}`)
      .replace('#include <opaque_fragment>', `{float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*rim*(k_<.5?vec3(.5,.28,.2):vec3(.22,.24,.28))*1.1;}
#include <opaque_fragment>`);
  }; return mat;
}
export async function readBody(b64) { // packed small, unpacked here
  const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return unpack(buf);
}
export function unpack(buf) {
  const d = new DataView(buf), nv = d.getUint32(0, true), nt = d.getUint32(4, true), nn = d.getUint32(8, true), lo = [16, 20, 24].map(i => d.getFloat32(i, true)), hi = [28, 32, 36].map(i => d.getFloat32(i, true)); let o = 40 + nn; const take = n => { const r = buf.slice(o, o + n); o += n; return r; };
  const I = new Uint32Array(take(nt * 12)), q = new Uint16Array(take(nv * 6)), n3 = new Int8Array(take(nv * 3)), C = new Uint8Array(take(nv * 4)), j3 = new Uint8Array(take(nv * 3)), w3 = new Uint8Array(take(nv * 3)), P = new Float32Array(nv * 3), K = new Float32Array(nv), N = new Float32Array(nv * 3), Cf = new Float32Array(nv * 3), J = new Uint8Array(nv * 4), W = new Float32Array(nv * 4), c = new THREE.Color();
  for (let i = 0; i < nv; i++) { const s = w3[i * 3] + w3[i * 3 + 1] + w3[i * 3 + 2] || 1; for (let k = 0; k < 3; k++) { P[i * 3 + k] = lo[k] + q[i * 3 + k] / 65535 * (hi[k] - lo[k]); N[i * 3 + k] = n3[i * 3 + k] / 127; J[i * 4 + k] = j3[i * 3 + k]; W[i * 4 + k] = w3[i * 3 + k] / s; } K[i] = C[i * 4 + 3]; c.setRGB(C[i * 4] / 255, C[i * 4 + 1] / 255, C[i * 4 + 2] / 255, THREE.SRGBColorSpace); Cf[i * 3] = c.r; Cf[i * 3 + 1] = c.g; Cf[i * 3 + 2] = c.b; }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(I) : I, 1)); for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['color', Cf, 3], ['kind', K, 1], ['skinIndex', J, 4], ['skinWeight', W, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, z)); return { g };
}
