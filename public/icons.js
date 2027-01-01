// Все значки и эмодзи мессенджера нарисованы здесь
const PATHS = {
  box: '<path d="M4 10h16v9a2 2 0 01-2 2H6a2 2 0 01-2-2zM3 10l2-6h14l2 6zM10 14h4"/>',
  swap: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  gift: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7S10 2 7.500 4 9 7 12 7zm0 0s2-5 4.500-3S15 7 12 7z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  plane: '<path d="M21 4L3 11l6 2.500L11 20l3-4.500 5 3.500z"/><path d="M9 13.500L21 4"/>',
  phone: '<rect x="6" y="2.500" width="12" height="19" rx="3.500"/><path d="M10.500 18h3"/>',
  chat: '<path d="M12 4c5 0 9 3.200 9 7.500S17 19 12 19c-1 0-2-.100-2.900-.400L4 20.500l1.500-3.800C4 15.300 3 13.500 3 11.500 3 7.200 7 4 12 4z"/><path d="M8 11.500h.010M12 11.500h.010M16 11.500h.010"/>',
  compose: '<path d="M12 4c5 0 9 3.200 9 7.500S17 19 12 19c-1 0-2-.100-2.900-.400L4 20.500l1.500-3.800C4 15.300 3 13.500 3 11.500 3 7.200 7 4 12 4z"/><path d="M12 8v7M8.500 11.500h7"/>',
  camera: '<path d="M3 9.500A2.500 2.500 0 015.500 7H7l1.500-2.500h7L17 7h1.500A2.500 2.500 0 0121 9.500v7a2.500 2.500 0 01-2.500 2.500h-13A2.500 2.500 0 013 16.500z"/><circle cx="12" cy="13" r="3.500"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="8.500" cy="9.500" r="1.500"/><path d="M4 18l5-5 4 4 3-3 4.500 4.500"/>',
  trash: '<path d="M4 7h16M9 7V5.500A1.500 1.500 0 0110.500 4h3A1.500 1.500 0 0115 5.500V7M6 7l1 11a2 2 0 002 2h6a2 2 0 002-2l1-11M10 11v5M14 11v5"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.700"/><circle cx="8" cy="17" r="2.700"/>',
  search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L20 20"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  more: '<path d="M12 5h.010M12 12h.010M12 19h.010" stroke-width="3.500"/>',
  clip: '<path d="M19 11.500l-7.500 7.500a4.600 4.600 0 01-6.500-6.500L13.500 4a3.100 3.100 0 014.400 4.400L9.500 17a1.600 1.600 0 01-2.200-2.200L15 7"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9.500h.010M15 9.500h.010"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="2"/><path d="M5 9v8a3 3 0 003 3h8a3 3 0 003-3V9M9.500 13h5"/>',
  people: '<circle cx="9" cy="8.500" r="3.500"/><path d="M3 19c0-3.300 2.700-5.500 6-5.500s6 2.200 6 5.500M16 5.500a3.300 3.300 0 010 6.300M17.500 14c2.200.600 3.500 2.500 3.500 5"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M5 20c0-3.900 3.100-6 7-6s7 2.100 7 6"/>',
  exit: '<path d="M10 4H7a3 3 0 00-3 3v10a3 3 0 003 3h3M15 8l4 4-4 4M19 12H9"/>',
  forward: '<path d="M14 5l7 6-7 6v-4c-6 0-9 2-11 6 0-7 4-10 11-10z"/>',
  reply: '<path d="M10 5l-7 6 7 6v-4c6 0 9 2 11 6 0-7-4-10-11-10z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 5a2 2 0 00-2-2H7a4 4 0 00-4 4v7a2 2 0 002 2"/>',
  check: '<path d="M5 13l4.500 4.500L19 7"/>',
  erase: '<path d="M9 5h9a3 3 0 013 3v8a3 3 0 01-3 3H9l-6-7z"/><path d="M11 9.500l5 5M16 9.500l-5 5"/>',
  star: '<path d="M12 3l2.700 5.600 6.100.800-4.500 4.200 1.100 6.100L12 16.800l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.800z"/>',
  shield: '<path d="M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>'
};

const icon = (name, size = 24) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

// Эмодзи: текст сообщения остаётся обычным, меняется только картинка
const EMOJI = (() => {
  const face = (inner, fill = '#ffd45c') => `<circle cx="16" cy="16" r="14" fill="${fill}"/>${inner}`;
  const line = d => `<path d="${d}" fill="none" stroke="#4a2c12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eyes = '<ellipse cx="11" cy="13" rx="1.800" ry="2.500" fill="#4a2c12"/><ellipse cx="21" cy="13" rx="1.800" ry="2.500" fill="#4a2c12"/>';
  const heart = (x, y, s, fill = '#ff4d6d') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-9 0-9-8-4-8c2 0 3.500 1.500 4 3 .500-1.500 2-3 4-3 5 0 5 8-4 14z" fill="${fill}"/>`;
  const thumb = '<rect x="4" y="14" width="6" height="14" rx="2.500" fill="#5b8cff"/><path d="M11 15c4-2 5-6 5-10 0-3 5-3 5 2 0 2-.500 4-1 6h6c3 0 3 4 1 4.500 2 1 1.500 4-.500 4.500 1.500 1 1 3.500-1 4 .500 1.500-.500 2.500-2.500 2.500h-7c-2 0-3.500-.500-5-1.500z" fill="#ffd45c"/>';
  return {
    '😀': face(eyes + '<path d="M8 19h16c-1 5-4 7-8 7s-7-2-8-7z" fill="#4a2c12"/><path d="M11 24c3-2 7-2 10 0-3 2.500-7 2.500-10 0z" fill="#ff6b81"/>'),
    '😂': face(line('M8 14l3-3 3 3M18 14l3-3 3 3') + '<path d="M8 18h16c-1 6-4 8-8 8s-7-2-8-8z" fill="#4a2c12"/><path d="M5 14c-3 4-3 7 0 7s3-3 0-7zM27 14c-3 4-3 7 0 7s3-3 0-7z" fill="#5ac8fa"/>'),
    '😍': face(heart(10.500, 13, .65) + heart(21.500, 13, .65) + line('M10 21c3 4 9 4 12 0')),
    '😊': face(line('M8 13q3-4 6 0M18 13q3-4 6 0M11 20q5 5 10 0') + '<circle cx="7.500" cy="19" r="2.500" fill="#ff8a80" opacity=".8"/><circle cx="24.500" cy="19" r="2.500" fill="#ff8a80" opacity=".8"/>'),
    '😎': face('<path d="M5 10h22v3c0 3-2 4-4.500 4S18 15 17 13h-2c-1 2-3 4-5.500 4S5 16 5 13z" fill="#263047"/>' + line('M11 22q5 3 10 0')),
    '🤔': face(eyes + line('M8 8l6 1M18 7q3-2 6 0M13 21l8-2') + '<path d="M7 27c2-5 5-6 9-5 2 .500 1 3-1 3l-3 .500c0 3-2 4-5 1.500z" fill="#f0a93c"/>'),
    '😢': face(eyes + line('M11 23q5-4 10 0') + '<path d="M22 17c-3 5-3 8 0 8s3-3 0-8z" fill="#5ac8fa"/>'),
    '😡': face(eyes + line('M7 8l7 3M25 8l-7 3M11 23q5-4 10 0'), '#ff6b4a'),
    '👍': thumb,
    '👎': `<g transform="translate(0 32) scale(1 -1)">${thumb}</g>`,
    '🙏': '<path d="M15 4c-2 0-3 2-3 5l-5 11 6 6 2-3z" fill="#ffd45c"/><path d="M17 4c2 0 3 2 3 5l5 11-6 6-2-3z" fill="#f5bd3d"/><path d="M4 22l5-3 6 7-4 4zM28 22l-5-3-6 7 4 4z" fill="#5b8cff"/>',
    '👏': '<path d="M8 17l5-9c1-2 4 0 3 2l3-4c2-2 4 0 3 2l1 0c3-1 4 1 3 3l-5 10c-3 6-9 8-14 3l-3-4c-1-3 2-4 4-3z" fill="#ffd45c"/><path d="M6 8L3 6M9 5L8 2M26 24l3 2M23 27l1 3" stroke="#f5a623" stroke-width="2" stroke-linecap="round"/>',
    '🔥': '<path d="M17 2c1 7 10 10 10 18 0 6-5 10-11 10S5 26 5 20c0-5 3-8 6-11 0 3 1 4 3 5 0-5 1-8 3-12z" fill="#ff6b35"/><path d="M16 16c1 4 6 5 6 9 0 3-3 5-6 5s-6-2-6-5c0-3 3-5 6-9z" fill="#ffd45c"/>',
    '❤️': heart(16, 17, 1.85),
    '🎉': '<path d="M3 29l8-18 10 10z" fill="#a06bff"/><path d="M7 20l5 5M9 15l8 8" stroke="#ffd45c" stroke-width="2"/><path d="M15 9q1-5 6-5M20 14q4-5 9-2M24 21l4 2" fill="none" stroke="#ff4d6d" stroke-width="2.500" stroke-linecap="round"/><circle cx="26" cy="6" r="2" fill="#5ac8fa"/><circle cx="14" cy="3" r="1.800" fill="#65d37a"/><circle cx="29" cy="17" r="1.800" fill="#ffd45c"/>',
    '💯': '<g fill="none" stroke="#ff4d5f" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l3-2v13"/><ellipse cx="14" cy="13.500" rx="4" ry="6.500"/><ellipse cx="25" cy="13.500" rx="4" ry="6.500"/><path d="M5 25q11-3 23-1M9 29q8-2 16-1"/></g>'
  };
})();

// Эмодзи только для Premium
const PREMIUM_EMOJI = {
  ':crown:': '<path d="M4 25L2 8l8 7 6-11 6 11 8-7-2 17z" fill="#ffc83d"/><rect x="4" y="25" width="24" height="4" rx="2" fill="#e89b12"/>',
  ':diamond:': '<path d="M8 5h16l6 8-14 16L2 13z" fill="#5ac8fa"/><path d="M2 13h28M11 13l5 16 5-16-5-8z" fill="none" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/>',
  ':star:': '<path d="M16 2l4 9 10 1-7.500 7 2 10-8.500-5-8.500 5 2-10L2 12l10-1z" fill="#ffd45c"/>',
  ':rocket:': '<path d="M16 2c7 5 8 14 5 21H11C8 16 9 7 16 2z" fill="#eef1f7"/><circle cx="16" cy="12" r="3.500" fill="#5b8cff"/><path d="M11 16l-6 9 7-2zM21 16l6 9-7-2z" fill="#ff4d6d"/><path d="M12 24l4 7 4-7z" fill="#ff9f1c"/>',
  ':cat:': '<path d="M4 3l8 6h8l8-6v15c0 7-5 11-12 11S4 25 4 18z" fill="#f5a623"/><circle cx="11" cy="17" r="2" fill="#2b1a0a"/><circle cx="21" cy="17" r="2" fill="#2b1a0a"/><path d="M14 21h4l-2 2.500z" fill="#ff6b81"/>',
  ':ghost:': '<path d="M5 29V14C5 7 10 3 16 3s11 4 11 11v15l-4-3-3.500 3-3.500-3-3.500 3L9 26z" fill="#cfd6ff"/><circle cx="12" cy="13" r="2.500" fill="#263047"/><circle cx="20" cy="13" r="2.500" fill="#263047"/>',
  ':moon:': '<path d="M21 3a14 14 0 108 19A12 12 0 0121 3z" fill="#ffe08a"/>',
  ':bolt:': '<path d="M19 2L5 18h8l-2 12 15-18h-9z" fill="#ffd21f"/>'
};
Object.assign(EMOJI, PREMIUM_EMOJI);

// Значки интерфейса и эффектов, тоже нарисованы здесь
Object.assign(EMOJI, {
  ':snow:': '<g fill="none" stroke="#9fd8ff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3v26M4.700 9.500l22.600 13M4.700 22.500l22.600-13M12 5l4 4 4-4M12 27l4-4 4 4M4 14l5.500-1.500L8 7M28 18l-5.500 1.500L24 25M4 18l5.500 1.500L8 25M28 14l-5.500-1.500L24 7"/></g>',
  ':money:': '<rect x="2" y="8" width="28" height="17" rx="3" fill="#3ecf7a"/><rect x="5" y="11" width="22" height="11" rx="2" fill="none" stroke="#d9ffe9" stroke-width="1.500"/><circle cx="16" cy="16.500" r="4" fill="#d9ffe9"/><path d="M16 14v5" stroke="#1f8a4d" stroke-width="1.800" stroke-linecap="round"/>',
  ':skull:': '<path d="M16 3C8 3 4 8.500 4 15c0 4 2 6 4 7v5a2 2 0 002 2h12a2 2 0 002-2v-5c2-1 4-3 4-7 0-6.500-4-12-12-12z" fill="#eef1f7"/><circle cx="11" cy="15" r="3.500" fill="#263047"/><circle cx="21" cy="15" r="3.500" fill="#263047"/><path d="M16 19l-2 3h4zM13 26v3M16 26v3M19 26v3" fill="#263047" stroke="#263047" stroke-width="1.500"/>',
  ':lock:': '<path d="M10 15V10a6 6 0 0112 0v5" fill="none" stroke="#c8cfdd" stroke-width="3"/><rect x="6" y="14" width="20" height="15" rx="5" fill="#ffc83d"/><path d="M16 19v5" stroke="#6b4a00" stroke-width="3" stroke-linecap="round"/>',
  ':unlock:': '<path d="M10 15V9a6 6 0 0112 0" fill="none" stroke="#c8cfdd" stroke-width="3" stroke-linecap="round"/><rect x="6" y="14" width="20" height="15" rx="5" fill="#8b93a7"/><path d="M16 19v5" stroke="#263047" stroke-width="3" stroke-linecap="round"/>'
});

const emoji = (e, size = 20) => `<svg class="emo" width="${size}" height="${size}" viewBox="0 0 32 32" role="img" aria-label="${e}">${EMOJI[e]}</svg>`;
const emojiSplit = new RegExp(`(${Object.keys(EMOJI).map(e => e.replace('\uFE0F', '')).join('|')})\uFE0F?`, 'u');

// Превращает текст в узлы: свои эмодзи рисуются, остальное остаётся текстом
function rich(text) {
  return String(text).split(emojiSplit).filter(Boolean).map(part => {
    const key = EMOJI[part] ? part : EMOJI[part + '\uFE0F'] ? part + '\uFE0F' : null;
    if (!key) return document.createTextNode(part);
    const box = document.createElement('span');
    box.innerHTML = emoji(key);
    return box.firstChild;
  });
}

// Элемент с текстом, в котором эмодзи нарисованы своими картинками
function richEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...rich(text));
  return e;
}

// Расставляет значки по разметке: <span data-icon="camera" data-size="24">
document.querySelectorAll('[data-icon]').forEach(e => e.innerHTML = icon(e.dataset.icon, e.dataset.size || 24));
