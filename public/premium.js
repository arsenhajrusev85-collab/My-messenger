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
      el('p', '', 'Украшения профиля, особые эмодзи и свой канал.'),
      button('Купить', buyWindow));
  }
  const until = el('p', 'sub', 'Действует до ' + new Date(me.premiumUntil).toLocaleString('ru'));
  const error = el('p', 'error');

  function choices(field, options, draw) {
    const box = el('div', 'choices');
    options.forEach(value => {
      const b = button('', () => {
        const next = { frame: me.frame, badge: me.badge, [field]: value };
        socket.emit('decorate', next, res => {
          if (res.error) return error.textContent = res.error;
          updateMe(res.me);
          openPremium();
        });
      }, 'choice' + (me[field] === value ? ' sel' : ''));
      draw(b, value);
      box.append(b);
    });
    return box;
  }

  const names = { '': 'Нет', gold: 'Золото', neon: 'Неон', fire: 'Огонь', ice: 'Лёд' };
  const mine = Object.values(people).find(p => p.channel && p.owner === me.id);
  modal('Premium включён', until,
    el('b', '', 'Рамка аватара'),
    choices('frame', Object.keys(names), (b, v) => b.textContent = names[v]),
    el('b', '', 'Значок рядом с именем'),
    choices('badge', ['', ':star:', '🔥', '❤️', '💯', ':crown:', ':diamond:'],
      (b, v) => v ? b.innerHTML = emoji(v, 26) : b.textContent = 'Нет'),
    mine ? button('Открыть мой канал', () => { closeModal(); openChat(mine.id); }) : button('Создать канал', channelWindow),
    error);
}

// своё окно вместо prompt(): в приложениях-обёртках prompt может не работать
function channelWindow() {
  const input = el('input', 'field');
  input.placeholder = 'Название канала';
  input.maxLength = 40;
  const error = el('p', 'error');
  modal('Новый канал', input, button('Создать', () => socket.emit('newChannel', input.value, res => {
    if (res.error) return error.textContent = res.error;
    closeModal();
    openChat(res.id);
  })), error);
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
  if (person?.frame) box.classList.add('frame-' + person.frame);
  return box;
};

const plainRow = row;
row = function (id, sub) {
  const item = plainRow(id, sub);
  if (people[id]?.badge) item.querySelector('.name').append(' ', ...rich(people[id].badge));
  return item;
};

const plainRender = renderChat;
renderChat = function () {
  plainRender();
  const info = people[current];
  if (info?.badge) $('title').append(' ', ...rich(info.badge));
  const readOnly = !!info?.channel && !(info.owner === me.id && me.premium);
  $('form').hidden = readOnly;
  if (readOnly) $('replyBar').hidden = $('emoji').hidden = true;
  if (info?.channel) $('status').textContent = 'канал · подписчиков: ' + info.subs +
    (info.owner === me.id ? (me.premium ? ' · вы пишете от канала' : ' · нужен Premium') : '');
};

const plainOpen = openChat;
openChat = function (id) {
  plainOpen(id);
  if (!people[id]?.channel) return;
  socket.emit('join', id, res => {
    if (res.error) return;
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
socket.on('channel', ({ channel, messages }) => {
  people[channel.id] = channel;
  chats[channel.id] = messages;
  renderList();
});
