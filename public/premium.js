// ===== Premium: окно покупки, украшения профиля, каналы =====
const OWNER = '@reichsleiters';

document.head.insertAdjacentHTML('beforeend', `<style>
  #modal { position: fixed; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center; padding: 20px; background: #05070bcc; }
  #modal .card { width: 100%; max-width: 360px; max-height: 90%; overflow-y: auto; background: #171b24; border: 1px solid #2b3244; border-radius: 28px; padding: 22px; display: flex; flex-direction: column; gap: 14px; }
  #modal h3 { text-align: center; }
  #modal ol { padding-left: 22px; display: flex; flex-direction: column; gap: 10px; line-height: 1.4; }
  #modal .choices { display: flex; flex-wrap: wrap; gap: 8px; }
  #modal .choice { min-width: 52px; height: 52px; padding: 0 10px; display: grid; place-items: center; border-radius: 16px; background: #212736; border: 2px solid transparent; }
  #modal .choice.sel { border-color: #5b8cff; }
  #modal .primary, #modal .link { width: 100%; text-align: center; }
  .ava.frame-gold { box-shadow: 0 0 0 2px #0f1218, 0 0 0 4px #ffc83d; }
  .ava.frame-neon { box-shadow: 0 0 0 2px #0f1218, 0 0 0 4px #b56bff, 0 0 12px 3px #b56bff; }
  .ava.frame-fire { box-shadow: 0 0 0 2px #0f1218, 0 0 0 4px #ff6b35, 0 0 10px 2px #ff6b35aa; }
  .ava.frame-ice { box-shadow: 0 0 0 2px #0f1218, 0 0 0 4px #5ac8fa, 0 0 10px 2px #5ac8faaa; }
</style>`);

// ===== Новогодние украшения строки чата, их видят собеседники =====
(() => {
  const url = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}")`;
  const { place, spark, flake } = XArt;
  const lamp = (x, y, light, color) => `<radialGradient id="o${x}"><stop offset="0" stop-color="${color}" stop-opacity=".8"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="p${x}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="${light}"/><stop offset="1" stop-color="${color}"/></radialGradient>` +
    `<circle cx="${x}" cy="${y}" r="9" fill="url(#o${x})"/><rect x="${x - 2}" y="${y - 7}" width="4" height="3" fill="#3c4a5e"/><ellipse cx="${x}" cy="${y}" rx="3.200" ry="4.800" fill="url(#p${x})"/>`;
  // еловая веточка с огоньками, повторяется по всей ширине строки
  let needles = '';
  for (let i = 0; i < 24; i++) needles += `M${i * 3} ${(3 + Math.sin(i / 24 * Math.PI) * 5).toFixed(1)}l-2 6M${i * 3} ${(3 + Math.sin(i / 24 * Math.PI) * 5).toFixed(1)}l4 -4`;
  const garland = url(72, 26, `<path d="${needles}" stroke="#248a56" stroke-width="1.500" stroke-linecap="round"/><path d="M0 3q36 12 72 0" fill="none" stroke="#6b4a2a" stroke-width="1.200"/>` +
    lamp(18, 15, '#ff9a9f', '#ff3b48') + lamp(54, 15, '#ffe27a', '#ffb800') + '<circle cx="0" cy="3" r="2.500" fill="#e0293d"/><circle cx="72" cy="3" r="2.500" fill="#e0293d"/>');
  const hang = (x, y, size, color, pattern) => `<path d="M${x} 0V${y + 2}" stroke="#d9b45a"/>` + place('bauble', x - size / 2, y, size, { color, pattern });
  const toys = url(100, 66, hang(18, 22, 30, 'red', 0) + hang(50, 32, 32, 'blue', 1) + hang(82, 14, 30, 'gold', 2) +
    spark(34, 16, 4, '', '#ffe9a8') + spark(68, 54, 3.500, '', '#ffe9a8'));
  const tree = url(92, 66, place('tree', 0, 1, 64) + place('gift', 52, 34, 32, { color: 'red' }) + place('gift', 72, 45, 20, { color: 'blue' }) +
    flake(70, 14, 5, '#cfe6ff', 1) + flake(86, 30, 3.500, '#cfe6ff', .8));
  const santa = url(104, 66, place('santa', 0, 1, 66) + place('sock', 66, 12, 40) + flake(66, 10, 4.500, '#cfe6ff', 1) + spark(64, 52, 4, '', '#ffe9a8'));

  // у каждого украшения свой цвет фона и картинки справа
  const styles = {
    garland: [`${garland} left top repeat-x`, 'linear-gradient(120deg, #1d3a35, #1a2233)'],
    toys: [`${toys} right 46px top / auto 56px no-repeat`, 'linear-gradient(120deg, #2b2450, #1a2233)'],
    tree: [`${tree} right 46px bottom / auto 56px no-repeat`, 'linear-gradient(120deg, #16382a, #1a2233)'],
    santa: [`${santa} right 46px center / auto 56px no-repeat`, 'linear-gradient(120deg, #4a1f2a, #1a2233)'],
    all: [`${garland} left top repeat-x`, `${toys} right 118px top / auto 36px no-repeat`, `${tree} right 46px bottom / auto 52px no-repeat`, 'linear-gradient(120deg, #4a1f2a, #16382a)']
  };
  const css = Object.entries(styles).map(([name, layers]) =>
    `html body #list .row.deco-${name}, html body .deco-preview.deco-${name} { background: ${layers.join(', ')}; }`).join('\n');

  document.head.insertAdjacentHTML('beforeend', `<style>
    ${css}
    html body .row.deco, .deco-preview.deco { border: 1px solid #ffd45c66; }
    .row.deco .info, .deco-preview div { text-shadow: 0 1px 3px #000, 0 0 6px #000; }
    .row.deco .info .preview { color: #d5dbea; }
    /* текст не залезает на игрушки */
    .row.deco .info .preview { margin-right: 118px; }
    .deco-preview { display: flex; align-items: center; gap: 12px; flex: none; height: 72px; padding: 0 12px; border-radius: 22px; background: #212736; }
    .deco-preview .ava { width: 48px; height: 48px; flex: none; display: grid; place-items: center; overflow: visible; }
    .deco-preview .ava img { width: 100%; height: 100%; object-fit: cover; }
  </style>`);
})();

function modal(title, ...nodes) {
  closeModal();
  const back = el('div', ''), card = el('div', 'card');
  back.id = 'modal';
  const close = el('button', 'link', 'Закрыть');
  close.type = 'button';
  close.onclick = closeModal;
  card.append(el('h3', '', title), ...nodes, close);
  back.append(card);
  back.onclick = e => { if (e.target === back) closeModal(); };
  document.body.append(back);
}
function closeModal() { document.getElementById('modal')?.remove(); }

function button(text, action, cls = 'primary') {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = action;
  return b;
}

function buyWindow() {
  const steps = el('ol', '');
  ['Для начала зайдите в Телеграм', `Напишите владельцу по покупке премиума ${OWNER}`,
    'Первыми вы скидываете ему 25 звёзд', 'Он начисляет вам премиум']
    .forEach(text => steps.append(el('li', '', text)));
  const link = el('a', 'primary', `Открыть ${OWNER}`);
  link.href = 'https://t.me/' + OWNER.slice(1);
  link.target = '_blank';
  link.rel = 'noopener';
  link.style.cssText = 'display:block;text-align:center;text-decoration:none;padding:14px';
  modal('Как купить Premium', steps, link);
}

function openPremium() {
  if (!me.premium) {
    return modal('Premium',
      el('p', '', 'Украшения профиля и особые эмодзи.'),
      button('Купить', buyWindow));
  }
  const until = el('p', 'sub', 'Действует до ' + new Date(me.premiumUntil).toLocaleString('ru'));
  const error = el('p', 'error');

  function choices(field, options, draw) {
    const box = el('div', 'choices');
    options.forEach(value => {
      const b = button('', () => {
        const next = { frame: me.frame, badge: me.badge, deco: me.deco || '', [field]: value };
        socket.emit('decorate', next, res => {
          if (res.error) return error.textContent = res.error;
          updateMe(res.me);
          openPremium();
        });
      }, 'choice' + ((me[field] || '') === value ? ' sel' : ''));
      draw(b, value);
      box.append(b);
    });
    return box;
  }

  const names = { '': 'Нет', gold: 'Золото', neon: 'Неон', fire: 'Огонь', ice: 'Лёд' };
  const decos = { '': 'Нет', garland: 'Гирлянда', toys: 'Игрушки', tree: 'Ёлка', santa: 'Дед Мороз', all: 'Всё сразу' };
  // пример того, что увидят собеседники
  const preview = el('div', 'deco-preview' + (me.deco ? ' deco deco-' + me.deco : ''));
  const text = el('div', '');
  text.append(el('b', '', me.name), el('div', 'sub', 'Ваш чат у других'));
  preview.append(avatarEl(me.id), text);
  modal('Premium включён', until,
    el('b', '', 'Рамка аватара'),
    choices('frame', Object.keys(names), (b, v) => b.textContent = names[v]),
    el('b', '', 'Значок рядом с именем'),
    choices('badge', ['', ':star:', '🔥', '❤️', '💯', ':crown:', ':diamond:'],
      (b, v) => v ? b.innerHTML = emoji(v, 26) : b.textContent = 'Нет'),
    el('b', '', 'Украшение чата в списке'),
    choices('deco', Object.keys(decos), (b, v) => b.textContent = decos[v]),
    preview,
    error);
}

function updateMe(next) {
  me = next;
  people[me.id] = next;
  setEmojiButtons();
  renderList();
  if (current) renderChat();
}

// особые эмодзи в панели
function setEmojiButtons() {
  document.querySelectorAll('#emoji .vip').forEach(b => b.remove());
  if (!me?.premium) return;
  Object.keys(PREMIUM_EMOJI).forEach(code => {
    const b = button('', () => $('text').setRangeText(code, $('text').selectionStart, $('text').selectionEnd, 'end'), 'vip');
    b.innerHTML = emoji(code, 30);
    b.onpointerdown = e => e.preventDefault();
    $('emoji').append(b);
  });
}

const plainAvatar = avatarEl;
avatarEl = function (id) {
  const box = plainAvatar(id);
  const person = id === me?.id ? me : people[id];
  if (person?.group) box.innerHTML = icon('people', 28);
  if (person?.frame) box.classList.add('frame-' + person.frame);
  return box;
};

const plainRow = row;
row = function (id, sub) {
  const item = plainRow(id, sub);
  if (people[id]?.badge) item.querySelector('.name').append(' ', ...rich(people[id].badge));
  if (people[id]?.deco) item.classList.add('deco', 'deco-' + people[id].deco);
  return item;
};

const plainRender = renderChat;
renderChat = function () {
  plainRender();
  const info = people[current];
  if (info?.badge) $('title').append(' ', ...rich(info.badge));
  const readOnly = !!info?.channel && info.owner !== me.id;
  $('form').hidden = readOnly;
  if (readOnly) $('replyBar').hidden = $('emoji').hidden = true;
  if (info?.channel) $('status').textContent = 'канал · подписчиков: ' + info.subs +
    (info.owner === me.id ? ' · вы пишете от канала' : '');
  if (info?.group) $('status').textContent = 'чат · участников: ' + info.subs;
};

const plainOpen = openChat;
openChat = function (id) {
  plainOpen(id);
  if (!people[id]?.channel && !people[id]?.group) return;
  socket.emit('join', id, res => {
    if (res.error) return;
    res.members?.forEach(u => people[u.id] = u);
    people[id] = res.channel;
    chats[id] = res.messages;
    renderList();
    if (current === id) renderChat();
  });
};

const plainActions = actions;
actions = function (m) {
  const info = people[current];
  if (!info?.channel) return plainActions(m);
  const items = [
    ['Копировать', () => navigator.clipboard.writeText(m.text), 'copy'],
    ['Переслать в Архив', () => addArchive(m.text, info.name), 'archive']
  ];
  if (info.owner === me.id) items.push(['Удалить у всех', () => socket.emit('delete', { chat: info.id, id: m.id }), 'trash']);
  sheet(items);
};

// в чужие каналы пересылать нельзя
const plainSheet = sheet;
sheet = function (items) {
  const locked = new Set(Object.values(people).filter(p => p.channel && p.owner !== me?.id).map(p => p.name));
  plainSheet(items.filter(([label, , name]) => name || !locked.has(label)));
};

const plainStart = start;
start = function (res) {
  plainStart(res);
  setEmojiButtons();
};

socket.on('premium', updateMe);
socket.on('channel', ({ channel, messages, members }) => {
  members?.forEach(u => people[u.id] = u);
  people[channel.id] = channel;
  chats[channel.id] = messages;
  renderList();
  if (current === channel.id) renderChat();
});
