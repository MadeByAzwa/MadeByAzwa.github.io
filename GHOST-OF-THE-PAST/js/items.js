/* Things you can carry. Each one is drawn on a 100 x 100 square centred on 0,0,
   so the same drawing works in the pocket, in a room and in a memory. */
const Items = (() => {
  const A = Art;
  const key = col => () => { A.oval(-22, -18, 17, 17, col); A.oval(-22, -18, 7, 7, '#2c2838'); A.poly([[-12, -10], [-6, -16], [34, 24], [28, 30]], col); A.poly([[20, 16], [30, 8], [36, 14], [27, 23]], col); };
  const jar = (fill, lid, mark) => () => {
    A.blob([[-22, -20], [22, -20], [27, -8], [26, 34], [18, 40], [-18, 40], [-26, 34], [-27, -8]], '#b9ccd0');
    A.poly([[-23, -4], [23, -4], [22, 35], [-22, 35]], fill, { w: 0 });
    A.box(-25, -38, 50, 18, lid); if (mark) mark();
  };
  const star = (x, y, r, col) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } A.poly(p, col, { w: 1.4, amp: .3 }); };
  const jug = water => () => {
    A.curve([[24, -18], [46, -14], [42, 14], [22, 20]], 6, '#4d6c80');
    A.blob([[-26, -34], [24, -34], [20, -16], [28, 14], [20, 38], [-20, 38], [-28, 14], [-20, -16]], '#8fb1bd');
    A.oval(0, -34, 25, 7, water ? '#cfe9f0' : '#4d6c80');
  };
  const plate = (col, rim, mark) => () => { A.oval(0, 0, 44, 44, rim); A.oval(0, 0, 31, 31, col, { w: 1.6 }); mark(); };
  const torch = on => () => { A.at(0, 0, 1, () => { if (on) A.poly([[-20, -26], [20, -26], [40, -50], [-40, -50]], '#ffe9a8', { w: 0 }); A.poly([[-20, -26], [20, -26], [12, -6], [-12, -6]], '#c2503f'); A.box(-11, -6, 22, 46, '#c2503f'); A.box(-4, 6, 8, 12, '#f0e8d6', { w: 1.4 }); A.oval(0, -27, 20, 6, on ? '#fff6d0' : '#8a9aa2'); }, .5); };
  const I = {
    scribble: { name: "Dad's scribble", say: "A peppermint wrapper with Dad's writing on it.", draw() { A.poly([[-38, -20], [-28, -28], [32, -22], [40, -12], [34, 26], [-34, 24]], '#d8ecdf'); [0, 1, 2].forEach(i => A.line([[-24, -8 + i * 12], [22 - i * 8, -8 + i * 12]], 2)); } },
    rex: { name: 'Rex', say: "Rex. Small, green and very chewed. Sami's second in command.", draw() { A.blob([[-42, 22], [-20, 4], [-6, -8], [4, -34], [24, -40], [40, -28], [36, -16], [20, -14], [22, 12], [14, 36], [2, 36], [0, 20], [-12, 34], [-22, 34], [-18, 16]], '#7dab60'); A.oval(26, -29, 3, 3, '#2c2838', { w: 0 }); [0, 1, 2].forEach(i => A.poly([[-14 + i * 8, -2 - i * 10], [-18 + i * 8, -14 - i * 10], [-6 + i * 8, -10 - i * 10]], '#dd8a3c', { w: 1.4 })); } },
    remote: { name: 'TV remote', say: "The remote. It's heavy, so there are batteries in it. Tap it again to open it.", draw() { A.at(0, 0, 1, () => { A.box(-13, -42, 26, 84, '#4a4558'); [0, 1, 2, 3, 4, 5].forEach(i => A.oval(-5 + i % 2 * 10, -28 + (i >> 1) * 13, 3.4, 3.4, '#c9cfdb', { w: 0 })); }, .4); } },
    batteries: { name: 'Batteries', say: 'Two batteries. Hopefully with something left in them.', draw() { [-16, 14].forEach(x => { A.box(x - 11, -28, 22, 58, '#c39a4e'); A.box(x - 11, -8, 22, 38, '#3a3548'); A.box(x - 5, -35, 10, 8, '#c9cfdb', { w: 1.6 }); }); } },
    torch: { name: 'Dead torch', say: "Sami's torch. It rattles when I shake it: there's nothing in it.", draw: torch(false) },
    torchlit: { name: 'Torch', say: "It works. Sami called it the monster stick.", draw: torch(true) },
    page: { name: "Sami's page", say: "Sami's caterpillar, on the back of my music.", draw() { A.box(-36, -28, 72, 56, '#f4eedd'); ['#5f9a55', '#e3c64a', '#dd8a3c', '#c2503f'].forEach((c, i) => A.oval(-24 + i * 16, 4, 8, 8, c, { w: 1.6 })); } },
    windkey: { name: 'Winding key', say: "Dad's winding key for the clock. He let Sami hold it on Sundays.", draw() { A.box(-6, -6, 12, 44, '#c39a4e'); A.oval(-18, -20, 16, 14, '#c39a4e'); A.oval(18, -20, 16, 14, '#c39a4e'); A.oval(-18, -20, 6, 5, '#2c2838'); A.oval(18, -20, 6, 5, '#2c2838'); } },
    kitchenkey: { name: 'Kitchen key', say: 'The kitchen key. It was in the clock the whole time.', draw: key('#a9b0b8') },
    photo: { name: 'Torn photo', say: "Our photo, in pieces. I'm the one who tore it.", draw() { A.poly([[-40, -28], [-4, -32], [2, -10], [-8, 4], [-42, 2]], '#d9c6a2'); A.poly([[6, -30], [40, -24], [38, 0], [4, 2], [10, -12]], '#c3ad8a'); A.poly([[-38, 10], [-6, 12], [-2, 36], [-36, 34]], '#cbb48c'); } },
    piece: { name: 'Last piece', say: 'The last piece of the photo, too small to make sense of by itself.', draw() { A.poly([[-28, -20], [-4, -26], [10, -16], [30, -20], [28, 22], [-26, 24], [-20, 2]], '#d9c6a2'); A.oval(2, 4, 9, 9, '#4a78b8', { w: 1.5 }); } },
    tape: { name: 'Sticky tape', say: "Dad fixed everything with this. It didn't always stay fixed.", draw() { A.oval(0, 0, 38, 38, '#d8c27a'); A.oval(0, 0, 20, 20, '#2c2838'); A.poly([[20, 28], [46, 34], [44, 44], [14, 38]], '#e6d59a'); } },
    mended: { name: 'Mended photo', say: 'All four of us.', draw() { A.box(-42, -32, 84, 64, '#efe3c8'); A.box(-35, -25, 70, 50, '#b98f62'); [-22, -7, 9, 23].forEach((x, i) => A.oval(x, i % 2 ? 2 : -6, 7, 8, '#ecc7a0', { w: 1.4 })); A.box(-6, -36, 12, 72, '#e6d59a', { w: 0 }); } },
    spoon: { name: 'Wooden spoon', say: "Mum's wooden spoon. Strong enough to lift a car, Dad said.", draw() { A.at(0, 0, 1, () => { A.poly([[-4, -10], [4, -10], [5, 46], [-5, 46]], '#b98554'); A.oval(0, -26, 14, 20, '#b98554'); A.oval(0, -26, 8, 13, '#99683d', { w: 1.2 }); }, .7); } },
    jug: { name: 'Two jugs', say: 'Two jugs, one inside the other. Both empty.', draw: jug(false) },
    water: { name: 'Jug of water', say: 'Cold water. I can hardly feel it.', draw: jug(true) },
    onion: { name: 'Onion', say: "An onion. Sami wore swimming goggles whenever Mum cut one.", draw() { A.blob([[0, -40], [8, -24], [32, -8], [34, 18], [14, 36], [-14, 36], [-34, 18], [-32, -8], [-8, -24]], '#c98a54'); A.curve([[0, -26], [-14, 4], [-6, 34]], 1.6); A.curve([[0, -26], [14, 4], [6, 34]], 1.6); } },
    lemon: { name: 'Lemon', say: 'A lemon from the bowl.', draw() { A.blob([[-42, 2], [-30, -16], [0, -27], [30, -16], [42, -2], [30, 18], [0, 27], [-30, 18]], '#e3c64a'); A.curve([[-18, -12], [0, -17], [16, -13]], 2, '#f6e9a4'); } },
    lentils: { name: 'Red lentils', say: 'Red lentils. There was always a jar of them.', draw: jar('#c9673e', '#8c8f8a') },
    spice: { name: 'The star jar', say: 'Blue lid, white star. The secret one.', draw: jar('#c98a3a', '#3f6fb0', () => star(0, -29, 9, '#f4f0e2')) },
    pDad: { name: "Dad's plate", say: "Dad's plate, big and blue, with a chip he said gave it character.", draw: plate('#7ea3c4', '#4c77a3', () => A.poly([[34, -30], [46, -24], [38, -12]], '#8a5b3c', { w: 1.5 })) },
    pMum: { name: "Mum's plate", say: "Mum's plate, with the flower on it.", draw: plate('#f3e3d0', '#c46a62', () => { for (let i = 0; i < 6; i++) A.oval(Math.cos(i * 1.047) * 11, Math.sin(i * 1.047) * 11, 7, 7, '#d98a80', { w: 1.3 }); A.oval(0, 0, 6, 6, '#e3c64a', { w: 1.3 }); }) },
    pSami: { name: "Sami's plate", say: "Sami's dinosaur plate. He wouldn't eat from anything else.", draw: plate('#d9e6b8', '#6d9a55', () => { A.blob([[-20, 8], [-10, -2], [2, -6], [8, -18], [18, -18], [20, -10], [14, -8], [12, 6], [4, 12], [-8, 11]], '#5f8a48', { w: 1.6 }); }) },
    pNoor: { name: 'My plate', say: 'Mine. Yellow, with a star.', draw: plate('#f6e2a0', '#d9a93c', () => star(0, 0, 15, '#e07f3a')) }
  };
  return { ...I, _jar: jar, _star: star };
})();
