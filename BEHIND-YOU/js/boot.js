// Studio intro, warm-up and loading
playIntro(() => { Snd.init(); Snd.resume(); Snd.volume(+$('vol').value); return Snd.ac(); }, () => { G.introDone = 1; if (!$('play').disabled) $('play').focus(); });
// boot: draw everything once so no scare stutters the first time
(async () => {
  G.pos.copy(World.at(0)); frame(.016); const vis = [...Object.values(mons).map(m => m.g), ...Object.values(faces), G.walker.g, ...Object.values(G.hands).map(h => h.g), ...Object.values(woods).map(m => m.g), ...crowd.map(m => m.g), G.double.g, G.tv.g, G.police && scene]; G.police.place(12); World.shadows.g.visible = true; chairs.woman = mons.pale.clone(); chairs.smiler = mons.smiler.clone(); for (const k of ['woman', 'smiler']) { scene.add(chairs[k].g); vis.push(chairs[k].g); } vis.push(chairs.chair); vis.push(Shade.g); for (const o of vis) o.visible = true; Object.values(mons).forEach((m, i) => m.g.position.copy(World.at(6 + i))); G.walker.g.position.copy(World.at(9));
  renderer.render(scene, camera); G.police.hide(); World.shadows.g.visible = false; for (const o of vis) if (o !== scene) o.visible = false;
  G.mirror.reset(); G.mirror.up = 1; G.mirror.tick(.001); renderer.render(scene, camera); G.mirror.reset(); requestAnimationFrame(loop); await Snd.load(k => $('play').textContent = `Loading ${Math.round(k * 100)}%`); $('play').textContent = 'Start walking'; $('play').disabled = false;
})();
