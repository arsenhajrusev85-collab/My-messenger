// ===== Новогодние модельки: всё нарисовано здесь, каждая в квадрате 100×100 =====
window.XArt = (() => {
  let uid = 0;
  const stops = list => list.map((c, i) => `<stop offset="${i / (list.length - 1)}" stop-color="${c}"/>`).join('');
  // блик сверху слева даёт объём, тень уходит к краям
  const round = (id, colors) => `<radialGradient id="${id}" cx="34%" cy="28%" r="78%">${stops(colors)}</radialGradient>`;
  const down = (id, colors) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(colors)}</linearGradient>`;
  const side = (id, colors) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${stops(colors)}</linearGradient>`;

  const RED = ['#ff8f8f', '#e0293d', '#8d0f22'];
  const GOLD = ['#fff6bf', '#ffcd3d', '#b87608'];
  const COLORS = {
    red: RED,
    blue: ['#b5dcff', '#3d7fee', '#17337e'],
    green: ['#b4f5cd', '#1fa862', '#0a4a2c'],
    purple: ['#e9d0ff', '#9550e3', '#421b78'],
    gold: GOLD
  };
  const FUR = ['#ffffff', '#f4f7ff', '#cbd6ee'];

  // пушистая полоска из кружков
  const fluff = (fill, points) => points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${fill})"/>`).join('');
  // искорка-крестик
  const spark = (x, y, r, cls = '', fill = '#fff') =>
    `<path class="${cls}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="${fill}"/>`;
  const flake = (x, y, r, color = '#fff', width = r / 6) => {
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, p = (dist, turn = 0) => `${(x + Math.cos(a + turn) * dist).toFixed(1)} ${(y + Math.sin(a + turn) * dist).toFixed(1)}`;
      d += `M${x} ${y}L${p(r)}M${p(r * .55)}L${p(r * .82, .28)}M${p(r * .55)}L${p(r * .82, -.28)}`;
    }
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width.toFixed(1)}" stroke-linecap="round"/>`;
  };

  function bauble({ color = 'red', pattern = 0 } = {}) {
    const n = ++uid, ball = 'b' + n, gold = 'g' + n, clip = 'c' + n;
    const decor = [
      // зигзаг
      '<path d="M10 55l10 9 10-9 10 9 10-9 10 9 10-9 10 9 10-9" fill="none" stroke="#fff2b8" stroke-width="4" stroke-linejoin="round"/><path d="M8 72q42 14 84 0M8 45q42 14 84 0" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>',
      // крупная снежинка
      flake(50, 61, 22, '#fff', 3.4) + '<circle cx="19" cy="61" r="3" fill="#fff2b8"/><circle cx="81" cy="61" r="3" fill="#fff2b8"/>',
      // пояс с горошком
      `<path d="M8 52q42 16 84 0v17q-42 16-84 0z" fill="url(#${gold})"/>` +
        [22, 36, 50, 64, 78].map((x, i) => `<circle cx="${x}" cy="${[66, 69, 70, 69, 66][i]}" r="3.4" fill="#fff"/>`).join('')
    ][pattern % 3];
    return `<defs>${round(ball, COLORS[color])}${down(gold, GOLD)}<clipPath id="${clip}"><circle cx="50" cy="60" r="36"/></clipPath></defs>
      <circle cx="50" cy="10" r="7" fill="none" stroke="#e3ab28" stroke-width="3.500"/>
      <rect x="37" y="14" width="26" height="14" rx="4" fill="url(#${gold})"/>
      <path d="M43 16v10M50 16v10M57 16v10" stroke="#a86c07" stroke-width="2" opacity=".6"/>
      <circle cx="50" cy="60" r="36" fill="url(#${ball})"/>
      <g clip-path="url(#${clip})">${decor}<path d="M14 60a36 36 0 0072 0q-4 30-36 30T14 60z" fill="#000" opacity=".16"/></g>
      <ellipse cx="35" cy="43" rx="7" ry="13" transform="rotate(38 35 43)" fill="#fff" opacity=".6"/>
      <circle cx="27" cy="57" r="3" fill="#fff" opacity=".6"/>
      <path d="M68 88q14-8 17-24" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".35"/>`;
  }

  function sock() {
    const n = ++uid, red = 'r' + n, fur = 'f' + n, green = 'n' + n, cane = 'c' + n;
    const body = 'M31 25h40v34c0 8-4 13-10 18L46 89c-12 10-33 6-34-9-.5-8 5-13 11-17l8-6z';
    return `<defs>${side(red, ['#ff6a6a', '#e0293d', '#9c1226'])}${round(fur, FUR)}${down(green, ['#5fd992', '#147a47'])}
        <pattern id="${cane}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="7" height="7" fill="#fff"/><rect width="3.500" height="7" fill="#e0293d"/></pattern></defs>
      <path d="M68 7q0-7 8-6t7 12v18" fill="none" stroke="url(#${cane})" stroke-width="7" stroke-linecap="round"/>
      <path d="M40 22V9q0-3 3-3h13q3 0 3 3v13z" fill="url(#${green})"/>
      <path d="M49.500 6v16" stroke="#ffd45c" stroke-width="4"/><path d="M49 7c-10-9-14 3 0 0 14 3 10-9 0 0" fill="#ffd45c"/>
      <path d="${body}" fill="url(#${red})"/>
      <path d="M12.500 78c0-7 5-12 11-15 12 2 21 14 19 27-11 9-29 4-30-12z" fill="url(#${fur})"/>
      <path d="M71 50c-11 1-18 9-17 21 3 2 5 4 7 6 6-5 10-10 10-18z" fill="url(#${fur})"/>
      <path d="M18 74q11 1 17 16M59 56q-2 7 2 14" fill="none" stroke="#b9c6e4" stroke-width="1.500" stroke-dasharray="3 4" stroke-linecap="round"/>
      <path d="M31 43l7 5 7-5 7 5 7-5 7 5 5-4" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      ${flake(49, 62, 9, '#fff', 1.8)}
      <circle cx="36" cy="68" r="2" fill="#ffd45c"/><circle cx="62" cy="38" r="2" fill="#ffd45c"/><circle cx="39" cy="36" r="2" fill="#ffd45c"/>
      <path d="M34 30v24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".28"/>
      <rect x="24" y="19" width="54" height="15" rx="7" fill="url(#${fur})"/>
      ${fluff(fur, [[27, 20, 7], [36, 18, 7], [46, 19, 7.500], [56, 18, 7], [66, 19, 7.500], [75, 21, 7], [28, 33, 6], [38, 35, 6], [49, 34, 6], [59, 35, 6], [69, 34, 6], [75, 31, 5.500]])}`;
  }

  function star() {
    const n = ++uid, gold = 's' + n, halo = 'h' + n;
    const outer = [[50, 7], [91, 37], [75, 86], [25, 86], [9, 37]];
    const inner = [[61, 37], [68, 59], [50, 72], [32, 59], [39, 37]];
    const ring = outer.map((p, i) => p.join(' ') + 'L' + inner[i].join(' ')).join('L');
    const facets = outer.map(([x, y], i) => `M50 51L${x} ${y}L${inner[i].join(' ')}z`).join('');
    return `<defs>${round(gold, GOLD)}<radialGradient id="${halo}"><stop offset="0" stop-color="#ffe27a" stop-opacity=".7"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient></defs>
      <circle cx="50" cy="50" r="50" fill="url(#${halo})"/>
      <path d="M${ring}z" fill="url(#${gold})" stroke="#e8a51d" stroke-width="3" stroke-linejoin="round"/>
      <path d="${facets}" fill="#fff" opacity=".38"/>
      ${spark(38, 40, 9)}${spark(64, 66, 5)}`;
  }

  function hat() {
    const n = ++uid, red = 'r' + n, fur = 'f' + n;
    return `<defs>${side(red, ['#ff7373', '#e0293d', '#981024'])}${round(fur, FUR)}</defs>
      <path d="M13 76C18 38 40 10 66 16c18 4 27 20 25 38l-17-13 3 37z" fill="url(#${red})"/>
      <path d="M66 16c-10 10-6 22 8 25l3 37c-9-18-16-34-31-41 2-12 9-20 20-21z" fill="#000" opacity=".14"/>
      <path d="M22 66q7-30 31-42" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".3"/>
      <rect x="10" y="73" width="72" height="17" rx="8.500" fill="url(#${fur})"/>
      ${fluff(fur, [[14, 78, 9], [26, 75, 10], [39, 77, 10], [52, 74, 10], [65, 77, 10], [77, 78, 9], [20, 88, 8], [33, 90, 8], [46, 88, 8.500], [59, 90, 8], [71, 88, 8]])}
      ${fluff(fur, [[90, 58, 9], [84, 53, 6], [96, 55, 4], [95, 65, 5], [85, 65, 6]])}`;
  }

  function santa() {
    const n = ++uid, red = 'r' + n, fur = 'f' + n, skin = 'k' + n;
    return `<defs>${side(red, ['#ff7373', '#e0293d', '#981024'])}${round(fur, FUR)}${round(skin, ['#ffe4cf', '#f6bd98', '#d98f6c'])}</defs>
      ${fluff(fur, [[22, 58, 12], [78, 58, 12], [24, 72, 13], [76, 72, 13], [36, 82, 14], [64, 82, 14], [50, 87, 13], [50, 72, 18]])}
      <circle cx="50" cy="50" r="24" fill="url(#${skin})"/>
      <path d="M18 38C20 14 42 2 62 8c14 4 23 15 25 31l-13-8 2 10z" fill="url(#${red})"/>
      <path d="M62 8c-6 9-2 18 12 23l2 10c-8-13-16-20-30-21 2-7 8-12 16-12z" fill="#000" opacity=".14"/>
      <rect x="21" y="33" width="58" height="12" rx="6" fill="url(#${fur})"/>
      ${fluff(fur, [[24, 39, 7], [34, 37, 7.500], [45, 39, 7], [56, 37, 7.500], [67, 39, 7], [76, 39, 7], [88, 44, 8], [83, 39, 5], [92, 50, 4]])}
      <circle cx="41" cy="51" r="3.200" fill="#2b1a18"/><circle cx="59" cy="51" r="3.200" fill="#2b1a18"/>
      <circle cx="42.200" cy="49.800" r="1.100" fill="#fff"/><circle cx="60.200" cy="49.800" r="1.100" fill="#fff"/>
      <path d="M35 46q6-4 11 0M54 46q6-4 11 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <circle cx="33" cy="60" r="5" fill="#ff7d7d" opacity=".55"/><circle cx="67" cy="60" r="5" fill="#ff7d7d" opacity=".55"/>
      <path d="M50 64c-6-7-20-5-24 5 8 7 19 6 24-1 5 7 16 8 24 1-4-10-18-12-24-5z" fill="#fff" stroke="#c3d0ea" stroke-width="1.200"/>
      <ellipse cx="50" cy="59" rx="6" ry="5" fill="#f29c82"/><ellipse cx="48" cy="57" rx="2" ry="1.500" fill="#fff" opacity=".6"/>
      <path d="M43 74q7 7 14 0z" fill="#8d2331"/>`;
  }

  function tree() {
    const n = ++uid, leaf = 't' + n, wood = 'w' + n;
    const tiers = [
      'M50 47L90 82q-7 6-13 0-7 8-14 1-6 8-13 1-7 7-13-1-7 7-14-1-6 6-13 0z',
      'M50 29L82 60q-6 6-11 0-5 7-11 1-5 7-10 1-5 6-10-1-6 6-11-1-5 6-11 0z',
      'M50 11L73 39q-5 5-9 0-4 6-9 1-5 5-10 0-5 5-9-1-4 5-9 0z'
    ];
    const toys = [['#ff4d5f', 36, 74], ['#ffd45c', 66, 72], ['#5ac8fa', 52, 79], ['#ffd45c', 39, 53], ['#ff4d5f', 60, 55], ['#c084ff', 49, 34]];
    return `<defs>${down(leaf, ['#55d08a', '#1c8a50', '#0b5233'])}${side(wood, ['#a96c3c', '#6d3f1f'])}</defs>
      <ellipse cx="50" cy="95" rx="32" ry="4.500" fill="#fff" opacity=".8"/>
      <rect x="43" y="79" width="14" height="16" rx="3" fill="url(#${wood})"/>
      ${tiers.map(d => `<path d="${d}" fill="url(#${leaf})" stroke="#0b5233" stroke-width="1" stroke-linejoin="round"/>`).join('')}
      <path d="M50 11l10 13q-5 4-7-1-3 5-7 0-2 4-6 1z" fill="#fff"/>
      <path d="M31 36q10 2 14 6M27 56q20 12 40-2M20 76q30 18 55-6" fill="none" stroke="#ffd45c" stroke-width="2.200" stroke-linecap="round" stroke-dasharray=".1 5"/>
      ${toys.map(([c, x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="${c}"/><circle cx="${x - 1.500}" cy="${y - 1.500}" r="1.400" fill="#fff" opacity=".8"/>`).join('')}
      <path d="M50 0l4 8.500 9 1-6.500 6 1.800 9-8.300-4.600-8.300 4.600 1.800-9-6.500-6 9-1z" fill="#ffd45c" stroke="#e8a51d" stroke-width="1.500" stroke-linejoin="round"/>`;
  }

  function gift({ color = 'red', ribbon = 'gold' } = {}) {
    const n = ++uid, box = 'x' + n, tape = 'y' + n;
    return `<defs>${side(box, COLORS[color])}${down(tape, COLORS[ribbon])}</defs>
      <rect x="14" y="42" width="72" height="52" rx="7" fill="url(#${box})"/>
      <path d="M14 42h72v9H14z" fill="#000" opacity=".22"/>
      <rect x="8" y="28" width="84" height="18" rx="6" fill="url(#${box})"/>
      <path d="M11 31h78" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".35"/>
      <rect x="43" y="28" width="14" height="66" fill="url(#${tape})"/>
      <path d="M49 29C36 2 12 12 22 23c6 8 18 7 27 6zM51 29C64 2 88 12 78 23c-6 8-18 7-27 6z" fill="url(#${tape})" stroke="#0003" stroke-width="1.200"/>
      <path d="M47 27C38 14 27 15 29 21s11 6 18 6zM53 27c9-13 20-12 18-6s-11 6-18 6z" fill="#000" opacity=".2"/>
      <rect x="42" y="22" width="16" height="13" rx="5" fill="url(#${tape})"/>
      ${spark(24, 60, 6)}${spark(72, 80, 5)}`;
  }

  function bag() {
    const n = ++uid, cloth = 'm' + n, gold = 'g' + n, cane = 'c' + n;
    const box = (x, y, w, options) => `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 100 100">${gift(options)}</svg>`;
    return `<defs>${round(cloth, ['#ff6b63', '#c7202f', '#6e0a18'])}${down(gold, GOLD)}
        <pattern id="${cane}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="7" height="7" fill="#fff"/><rect width="3.500" height="7" fill="#e0293d"/></pattern></defs>
      <ellipse cx="50" cy="93" rx="37" ry="4" fill="#000" opacity=".3"/>
      <path d="M75 38V20q0-9 8-9t8 8" fill="none" stroke="url(#${cane})" stroke-width="6" stroke-linecap="round"/>
      <g class="hop">${box(20, 6, 34, { color: 'green', ribbon: 'gold' })}</g>
      <g class="hop late">${box(47, 1, 32, { color: 'blue', ribbon: 'red' })}</g>
      <g class="hop later">${box(5, 22, 28, { color: 'purple', ribbon: 'gold' })}</g>
      <g class="breathe">
        <path d="M30 40h40c-2 3-2 5 0 7 16 9 24 23 22 34-2 11-18 13-42 13S10 92 8 81c-2-11 6-25 22-34 2-2 2-4 0-7z" fill="url(#${cloth})"/>
        <path d="M25 33q7 8 12 2 6 9 13 2 7 7 13-2 5 6 12-2l-5 12H30z" fill="url(#${cloth})" stroke="#8a1020" stroke-width="1"/>
        <path d="M34 50q-9 12-10 28M66 50q8 10 10 24M47 49q-2 8 0 13" fill="none" stroke="#000" stroke-width="2.500" stroke-linecap="round" opacity=".18"/>
        <path d="M22 62q-7 9-8 18" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".3"/>
        <path d="M29 43q21 9 42 0" fill="none" stroke="url(#${gold})" stroke-width="7" stroke-linecap="round"/>
        <path d="M62 47q5 8 3 15M63 47q12 4 12 13" fill="none" stroke="#ffcd3d" stroke-width="3" stroke-linecap="round"/>
        <circle cx="65" cy="64" r="4.500" fill="url(#${gold})"/><circle cx="76" cy="62" r="4.500" fill="url(#${gold})"/>
        <circle cx="47" cy="72" r="15" fill="url(#${gold})"/><circle cx="47" cy="72" r="11.500" fill="none" stroke="#a86c07" stroke-width="1.200" stroke-dasharray="2.500 3"/>
        ${flake(47, 72, 9, '#fff', 2)}
      </g>`;
  }

  // новогодний ящик: тот самый кейс, который лежит в инвентаре
  function crate() {
    const n = ++uid, red = 'r' + n, lid = 'l' + n, gold = 'g' + n;
    return `<defs>${down(red, ['#d52a3b', '#7d0e1e'])}${down(lid, ['#2fb06a', '#0e5a34'])}${down(gold, GOLD)}</defs>
      <ellipse cx="50" cy="92" rx="42" ry="4.500" fill="#000" opacity=".3"/>
      <rect x="10" y="48" width="80" height="42" rx="8" fill="url(#${red})"/>
      <path d="M14 63h72M14 76h72" stroke="#000" stroke-width="2" opacity=".2"/>
      <path d="M10 48V38q0-20 22-20h36q22 0 22 20v10z" fill="url(#${lid})"/>
      <path d="M18 31q6-8 17-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
      <path d="M22 20h10v70H22zM68 20h10v70H68z" fill="url(#${gold})"/>
      <rect x="8" y="44" width="84" height="9" rx="3" fill="url(#${gold})"/>
      <circle cx="27" cy="48.500" r="2" fill="#a86c07"/><circle cx="73" cy="48.500" r="2" fill="#a86c07"/>
      <rect x="39" y="42" width="22" height="25" rx="6" fill="url(#${gold})" stroke="#a86c07" stroke-width="1.500"/>
      <circle cx="50" cy="52" r="4" fill="#5d3a02"/><path d="M48 53h4l1.500 8h-7z" fill="#5d3a02"/>
      ${fluff_snow()}${spark(15, 16, 6, '', '#ffe9a8')}${spark(89, 28, 5)}`;
  }
  // снег на крышке
  function fluff_snow() {
    return '<path d="M24 21q8-9 20-6 6-6 15-1 12-2 17 8-6 5-10 0-5 7-11 1-6 4-10-2-7 7-11 0-5 4-10 0z" fill="#fff"/>';
  }

  const draw = { bauble, sock, star, hat, santa, tree, gift, bag, crate };
  const body = (name, options) => draw[name](options);
  // вставить модельку внутрь другого рисунка
  const place = (name, x, y, size, options) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 100 100" overflow="visible">${body(name, options)}</svg>`;
  return { body, place, spark, flake };
})();
