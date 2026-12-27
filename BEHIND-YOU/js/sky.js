// The diamond that hangs over every Azwa world. Mostly dark. Sometimes it lights up.
G.diamond = (() => {
  const geo = new THREE.OctahedronGeometry(1, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, a: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 n,v,p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 n,v,p;uniform float k,a,t;void main(){float f=pow(1.-abs(dot(normalize(n),v)),1.6);float in_=.5+.5*sin(p.y*5.+t*.7+p.x*3.);vec3 c=mix(vec3(.05,.08,.1),vec3(.55,.82,1.),f*.55+k*(.45+.4*in_));gl_FragColor=vec4(c*(.35+k*1.1),a*(.3+.5*f+k*.4));}' });
  const o = new THREE.Mesh(geo, m); o.scale.set(3.4, 6.4, 3.4); o.frustumCulled = false; scene.add(o); const gl = World.glow(0x8fc4ff, 34); let side = -1, next = 12, on = 0, lit = 0;
  return { reset() { side = pick([-1, 1]); next = G.t + rnd(14, 30); o.rotation.set(rnd(-.35, .35), rnd(0, 6), rnd(-.35, .35)); }, tick(dt) {
    const c = camera.position, clear = Math.max(0, Math.min(1, (World.moon.intensity - .16) / .3)) * (G.mode === 'menu' ? .8 : 1); if (G.t > next) { on = rnd(3, 6); next = G.t + on + rnd(28, 60); } on -= dt; lit += ((on > 0 ? 1 : 0) - lit) * Math.min(1, dt * 1.4); o.visible = clear > .02; o.rotation.y += dt * .05;
    o.position.set(c.x + side * 27, c.y + 44, c.z - 104); gl.position.copy(o.position); m.uniforms.k.value = lit; m.uniforms.a.value = clear; m.uniforms.t.value = G.t; gl.material.opacity = lit * .3 * clear; } };
})();
