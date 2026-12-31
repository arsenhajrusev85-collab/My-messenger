// ===== Новогоднее оформление. Чтобы убрать после праздников, удалите подключение в index.html =====
(() => {
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

  const toys = {
    ball: color => `<circle cx="14" cy="21" r="12" fill="${color}"/><rect x="10" y="5" width="8" height="6" rx="2" fill="#ffd45c"/><path d="M7 18q1-6 6-7" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".7"/><path d="M3 23q11 6 22 0" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>`,
    sock: () => `<path d="M8 6h13v17c0 8-5 12-11 12-5 0-9-2-9-6s4-5 7-7z" fill="#e5484d"/><rect x="6" y="4" width="17" height="8" rx="3" fill="#fff"/><path d="M2 27q6 1 7 8" fill="none" stroke="#fff" stroke-width="3"/><circle cx="14" cy="19" r="1.600" fill="#fff"/><circle cx="12" cy="25" r="1.600" fill="#fff"/>`,
    star: () => `<path d="M14 6l3.500 8 8.500 1-6.500 6 2 9-7.500-4.500L6.500 30l2-9L2 15l8.500-1z" fill="#ffd45c"/>`,
    hat: () => `<path d="M3 29C6 12 15 5 26 12l-4 4 2 13z" fill="#e5484d"/><rect x="1" y="26" width="26" height="8" rx="4" fill="#fff"/><circle cx="26" cy="14" r="4" fill="#fff"/>`
  };
  const hanging = [toys.ball('#e5484d'), toys.sock(), toys.ball('#5b8cff'), toys.star(), toys.ball('#35b46f'), toys.hat(), toys.ball('#b56bff')];
  const lamps = ['#ff5a5f', '#ffd45c', '#4fd18b', '#5ac8fa', '#c084ff'];

  function garland() {
    const box = document.createElement('div');
    box.className = 'garland';
    let lights = '', hung = '';
    // нитка провисает волнами по 72px, на неё крепятся лампочки и игрушки
    for (let i = 0; i < 14; i++) {
      const x = i * 72;
      lights += `<path d="M${x} 2q36 24 72 0" fill="none" stroke="#2f6b4a" stroke-width="2.500"/>`;
      [[18, 11], [54, 11]].forEach(([dx, y], j) => {
        const n = i * 2 + j;
        lights += `<ellipse class="lamp l${n % 3}" cx="${x + dx}" cy="${y + 7}" rx="4.500" ry="6.500" fill="${lamps[n % lamps.length]}" style="color:${lamps[n % lamps.length]}"/>`;
      });
      hung += `<g transform="translate(${x + 22} 14)"><g class="toy t${i % 3}"><path d="M14 0v6" stroke="#9aa4ba" stroke-width="1.500"/>${hanging[i % hanging.length]}</g></g>`;
    }
    box.innerHTML = svg(1008, 52, hung + lights);
    return box;
  }

  // узор на фоне переписки: ёлка, носок, шарик, снежинка, подарок
  const flake = (x, y, r) => `<path transform="translate(${x} ${y})" d="M0-${r}V${r}M-${r} 0H${r}M-${r * .7}-${r * .7}L${r * .7} ${r * .7}M${r * .7}-${r * .7}L-${r * .7} ${r * .7}"/>`;
  const wallpaper = encodeURIComponent(svg(180, 180, `<g fill="none" stroke="#8fa8d8" stroke-opacity=".2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M35 14L20 36h9L16 54h38L41 36h9zM35 54v8"/><path d="M112 18h18v24c0 9-6 14-14 14-6 0-11-3-11-8s6-6 7-9zM112 26h18"/>
    <circle cx="50" cy="118" r="16"/><path d="M45 102v-6h10v6M35 122q15 8 30 0"/><path d="M115 112h36v30h-36zM112 104h42v8h-42zM133 104v38M133 104q-14-16-16-4M133 104q14-16 16-4"/>
    ${flake(85, 75, 9)}${flake(160, 75, 6)}${flake(15, 90, 5)}${flake(92, 160, 7)}${flake(160, 14, 5)}</g>`));

  document.head.insertAdjacentHTML('beforeend', `<style>
    .garland { position: absolute; left: 0; right: 0; height: 52px; overflow: hidden; pointer-events: none; z-index: 2; }
    #side .garland { top: 0; }
    #chat .garland { top: 62px; }
    #side header { padding-top: 46px !important; }
    html body #chat { background-image: url("data:image/svg+xml,${wallpaper}"); }
    html body #chat #messages { padding-top: 118px; }
    .lamp { animation: blink 1.5s ease-in-out infinite; filter: drop-shadow(0 0 4px currentColor); }
    .l1 { animation-delay: -.5s; } .l2 { animation-delay: -1s; }
    .toy { transform-box: fill-box; transform-origin: top center; animation: swing 3.2s ease-in-out infinite alternate; }
    .t1 { animation-delay: -1.1s; } .t2 { animation-delay: -2.3s; }
    #snow { position: fixed; inset: 0; pointer-events: none; z-index: 4; overflow: hidden; }
    #snow i { position: absolute; top: -10px; border-radius: 50%; background: #fff; animation: fall linear infinite; }
    #appName::after, .logo::after { content: ''; display: inline-block; width: 26px; height: 32px; vertical-align: middle; margin-left: 8px;
      background: url("data:image/svg+xml,${encodeURIComponent(svg(32, 36, toys.hat()))}") center / contain no-repeat; }
    .logo { position: relative; }
    .logo::after { position: absolute; top: -18px; right: -12px; width: 46px; height: 52px; transform: rotate(14deg); }
    @keyframes blink { 50% { opacity: .35; } }
    @keyframes swing { from { transform: rotate(-7deg); } to { transform: rotate(7deg); } }
    @keyframes fall { to { transform: translate(30px, 105vh); } }
    @media (prefers-reduced-motion: reduce) { .lamp, .toy { animation: none; } #snow { display: none; } }
  </style>`);

  document.getElementById('side').prepend(garland());
  document.getElementById('chat').prepend(garland());

  const snow = document.createElement('div');
  snow.id = 'snow';
  for (let i = 0; i < 28; i++) {
    const f = document.createElement('i');
    const size = 2 + Math.random() * 4;
    f.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${.2 + Math.random() * .4};` +
      `animation-duration:${9 + Math.random() * 12}s;animation-delay:-${Math.random() * 20}s`;
    snow.append(f);
  }
  document.body.append(snow);
})();
