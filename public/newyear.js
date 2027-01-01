// ===== Новогоднее оформление. Чтобы убрать после праздников, удалите подключение в index.html =====
(() => {
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

  const hanging = [
    ['bauble', { color: 'red', pattern: 0 }], ['sock'], ['bauble', { color: 'blue', pattern: 1 }], ['star'],
    ['bauble', { color: 'green', pattern: 2 }], ['hat'], ['bauble', { color: 'purple', pattern: 1 }]
  ];
  const lamps = [['#ffb3b5', '#ff3b48'], ['#fff3bd', '#ffc21f'], ['#c3ffdd', '#1fcf74'], ['#c9efff', '#2aa9ee'], ['#eedcff', '#a75cf0']];

  // еловая ветка: хвоинки вдоль провисающей нитки
  function needles(x) {
    let dark = '', light = '';
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, px = x + 72 * t, py = 3 + 30 * t * (1 - t) * 1.6;
      const lean = i % 2 ? 2 : -2;
      dark += `M${px.toFixed(1)} ${py.toFixed(1)}l${lean - 4} 7M${px.toFixed(1)} ${py.toFixed(1)}l${lean + 4} -6`;
      light += `M${px.toFixed(1)} ${py.toFixed(1)}l${lean + 3} 7M${px.toFixed(1)} ${py.toFixed(1)}l${lean - 3} -6`;
    }
    return `<path d="${dark}" stroke="#17603d" stroke-width="2" stroke-linecap="round"/><path d="${light}" stroke="#2f9c63" stroke-width="1.600" stroke-linecap="round"/>` +
      `<path d="M${x} 3q36 24 72 0" fill="none" stroke="#6b4a2a" stroke-width="1.600"/>`;
  }

  function garland() {
    const box = document.createElement('div');
    box.className = 'garland';
    let branch = '', lights = '', hung = '', bows = '';
    const glow = lamps.map(([a, b], i) => `<radialGradient id="GID-${i}"><stop offset="0" stop-color="${b}" stop-opacity=".75"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="LID-${i}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('');
    for (let i = 0; i < 14; i++) {
      const x = i * 72;
      branch += needles(x);
      [[17, 13], [55, 13]].forEach(([dx, y], j) => {
        const n = i * 2 + j, c = n % lamps.length;
        lights += `<g class="lamp l${n % 3}"><circle cx="${x + dx}" cy="${y + 8}" r="11" fill="url(#GID-${c})"/><ellipse cx="${x + dx}" cy="${y + 8}" rx="4.200" ry="6" fill="url(#LID-${c})"/></g>` +
          `<rect x="${x + dx - 2.500}" y="${y - 1}" width="5" height="4" rx="1" fill="#3c4a5e"/>`;
      });
      const [name, options] = hanging[i % hanging.length];
      hung += `<g transform="translate(${x + 20} 13)"><g class="toy t${i % 3}"><path d="M16 0v9" stroke="#d9b45a" stroke-width="1.200"/>${XArt.place(name, 0, 7, 32, options)}</g></g>`;
      // бантик в местах крепления
      bows += `<g transform="translate(${x} 5)"><path d="M0 0c-7-8-13-3-10 1s7 3 10-1c7-8 13-3 10 1s-7 3-10-1z" fill="#e0293d"/><path d="M-1 1l-5 10 4-1 2 3 1-11 1 11 2-3 4 1-5-10z" fill="#c31c30"/><circle r="2.600" fill="#ff6a6a"/></g>`;
    }
    // у каждой гирлянды свои имена градиентов
    const tag = 'n' + Math.random().toString(36).slice(2, 7);
    box.innerHTML = svg(1008, 60, `<defs>${glow}</defs>${branch}${hung}${lights}${bows}`).replace(/(GID|LID)-/g, '$1' + tag);
    return box;
  }

  // узор на фоне переписки: ёлка, носок, шарик, подарок, леденец, варежка, пряник
  const flake = (x, y, r) => XArt.flake(x, y, r, '#8fa8d8', 1.6).replace('stroke=', 'stroke-opacity=".22" stroke=');
  const wallpaper = encodeURIComponent(svg(240, 240, `<g fill="none" stroke="#8fa8d8" stroke-opacity=".17" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M40 16L27 33q5 3 8 0L21 51q8 5 12 0l7 5 7-5q4 5 12 0L45 33q3 3 8 0zM40 56v9M36 65h8M40 6l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/>
    <path d="M132 24h20v22c0 5-3 8-6 11l-8 6c-6 5-15 1-14-6 1-5 5-7 8-10zM129 16h26v8h-26zM133 55q6 0 8 8M152 40q-8 1-8 9"/>
    <circle cx="206" cy="64" r="17"/><path d="M201 47v-6h10v6M206 41v-7M191 57q15 8 30 0M190 70q16 10 32 0"/>
    <path d="M22 112h40v32H22zM18 103h48v9H18zM42 103v41M42 103c-16-18-22-2-10 0M42 103c16-18 22-2 10 0"/>
    <path d="M112 156v-42c0-14 22-14 22 0M122 156v-42c0-3 3-3 3 0M112 156h10M112 126l10-7M112 140l10-7M112 153l10-7"/>
    <path d="M190 128c0-14 28-14 28 0v18h-28v-4c-12 2-14-16 0-12zM188 146h32v9h-32z"/>
    <path d="M60 178a10 10 0 1110 0c8 0 18-4 18 4s-12 4-14 10c0 7 12 18 5 22-6 3-7-10-14-10s-8 13-14 10c-7-4 5-15 5-22-2-6-14-2-14-10s10-4 18-4zM61 167h.100M69 167h.100M65 190h.100M65 199h.100M61 173q4 3 8 0"/>
    <path d="M165 188l6 12 14 2-10 9 2 13-12-6-12 6 2-13-10-9 14-2z"/></g>
    ${flake(90, 40, 11)}${flake(175, 20, 7)}${flake(95, 92, 8)}${flake(155, 100, 12)}${flake(15, 80, 6)}${flake(230, 105, 7)}${flake(25, 225, 9)}${flake(120, 215, 11)}${flake(215, 195, 8)}${flake(232, 14, 6)}`));

  document.head.insertAdjacentHTML('beforeend', `<style>
    .garland { position: absolute; left: 0; right: 0; height: 60px; overflow: hidden; pointer-events: none; z-index: 2; }
    #side .garland { top: 0; }
    #chat .garland { top: 62px; }
    #side header { padding-top: 54px !important; }
    html body #chat { background-image: url("data:image/svg+xml,${wallpaper}"); }
    html body #chat #messages { padding-top: 126px; }
    .lamp { animation: blink 1.5s ease-in-out infinite; }
    .l1 { animation-delay: -.5s; } .l2 { animation-delay: -1s; }
    .toy { transform-box: fill-box; transform-origin: top center; animation: swing 3.2s ease-in-out infinite alternate; }
    .t1 { animation-delay: -1.1s; } .t2 { animation-delay: -2.3s; }
    #snow { position: fixed; inset: 0; pointer-events: none; z-index: 4; overflow: hidden; }
    #snow i { position: absolute; top: -16px; border-radius: 50%; background: #fff; animation: fall linear infinite; }
    #snow i.flake { background: url("data:image/svg+xml,${encodeURIComponent(svg(24, 24, XArt.flake(12, 12, 11, '#dff1ff', 1.7)))}") center / contain no-repeat; border-radius: 0; }
    #appName::after, .logo::after { content: ''; display: inline-block; width: 26px; height: 32px; vertical-align: middle; margin-left: 8px;
      background: url("data:image/svg+xml,${encodeURIComponent(svg(100, 100, XArt.body('hat')))}") center / contain no-repeat; }
    .logo { position: relative; }
    .logo::after { position: absolute; top: -18px; right: -12px; width: 46px; height: 52px; transform: rotate(14deg); }
    @keyframes blink { 50% { opacity: .35; } }
    @keyframes swing { from { transform: rotate(-7deg); } to { transform: rotate(7deg); } }
    @keyframes fall { to { transform: translate(30px, 105vh) rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .lamp, .toy { animation: none; } #snow { display: none; } }
  </style>`);

  document.getElementById('side').prepend(garland());
  document.getElementById('chat').prepend(garland());

  const snow = document.createElement('div');
  snow.id = 'snow';
  for (let i = 0; i < 28; i++) {
    const f = document.createElement('i');
    // каждая третья — настоящая снежинка, остальные — мелкий снег
    if (i % 3 === 0) f.className = 'flake';
    const size = i % 3 === 0 ? 9 + Math.random() * 8 : 2 + Math.random() * 3;
    f.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${.2 + Math.random() * .4};` +
      `animation-duration:${9 + Math.random() * 12}s;animation-delay:-${Math.random() * 20}s`;
    snow.append(f);
  }
  document.body.append(snow);
})();
