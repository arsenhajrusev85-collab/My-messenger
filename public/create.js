// ===== Кнопка «+»: новый канал, новый чат, новый контакт =====
document.head.insertAdjacentHTML('beforeend', `<style>
  #plus { position: absolute; inset: 0; z-index: 6; }
  #plus .box { position: absolute; right: 20px; bottom: 162px; min-width: 232px; padding: 8px; display: flex; flex-direction: column; gap: 2px;
    background: #171b24; border: 1px solid #2b3244; border-radius: 22px; box-shadow: 0 12px 32px #000a; animation: plus-in .18s ease-out; transform-origin: bottom right; }
  #plus .box button { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 16px; text-align: left; font-size: 16px; }
  #plus .box button:hover { background: #212736; }
  @keyframes plus-in { from { opacity: 0; transform: scale(.7); } }
  .msg .mention { color: #8fb4ff; text-decoration: underline; cursor: pointer; overflow-wrap: anywhere; }
  .msg.mine .mention { color: #fff; }
  #modal .card-ava { width: 84px; height: 84px; align-self: center; display: grid; place-items: center; font-size: 34px; flex: none; }
  #modal img.card-ava, #modal .card-ava img { object-fit: cover; }
  #modal .pick { display: flex; flex-direction: column; gap: 4px; max-height: 260px; overflow-y: auto; }
  #modal .pick label { display: flex; align-items: center; gap: 12px; flex: none; padding: 8px 10px; border-radius: 16px; background: #212736; }
  #modal .pick .ava { width: 36px; height: 36px; flex: none; display: grid; place-items: center; }
  #modal .pick .ava img { width: 100%; height: 100%; object-fit: cover; }
  #modal .pick span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #modal .pick input { width: 20px; height: 20px; accent-color: #5b8cff; }
</style>`);

const closePlus = () => document.getElementById('plus')?.remove();

function plusMenu() {
  closePlus();
  const back = el('div', ''), box = el('div', 'box');
  back.id = 'plus';
  [['Создать канал', 'compose', channelWindow],
    ['Создать чат', 'chat', groupWindow],
    ['Добавить в контакты', 'person', contactWindow]
  ].forEach(([label, name, action]) => {
    const b = button(label, () => { closePlus(); action(); }, '');
    b.insertAdjacentHTML('afterbegin', icon(name, 22));
    box.append(b);
  });
  back.append(box);
  back.onclick = e => { if (e.target === back) closePlus(); };
  $('side').append(back);
}

// выбор перед созданием: публичный с юзернеймом или частный по ссылке
function accessPicker() {
  let type = 'public', checked = '';
  const choices = el('div', 'choices');
  const username = el('input', 'field');
  username.placeholder = '@юзернейм';
  username.maxLength = 32;
  username.autocapitalize = 'off';
  const hint = el('p', 'sub');
  const buttons = [['public', 'Публичный'], ['private', 'По ссылке']].map(([key, label]) => {
    const b = button(label, () => { type = key; draw(); }, 'choice');
    b.dataset.type = key;
    return b;
  });
  choices.append(...buttons);
  function draw() {
    buttons.forEach(b => b.classList.toggle('sel', b.dataset.type === type));
    username.hidden = type !== 'public';
    hint.className = 'sub';
    hint.textContent = type === 'public' ? 'Его смогут найти в поиске и вступить' : 'Войти можно только по частной ссылке. Она появится после создания';
  }
  username.oninput = () => {
    const name = username.value = username.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    checked = name;
    draw();
    if (name) socket.emit('checkName', name, error => {
      if (name !== checked || type !== 'public') return;
      hint.className = error ? 'error' : 'sub ok';
      hint.textContent = error || '@' + name + ' свободен';
    });
  };
  draw();
  return { nodes: [choices, username, hint], value: () => ({ type, username: username.value }) };
}

function created(res) {
  closeModal();
  openChat(res.id);
  const info = people[res.id];
  if (info?.invite) linkWindow(info);
}

const inviteLink = info => location.origin + '/?join=' + info.invite;
const linkCode = text => String(text).match(/[?&]join=([A-Za-z0-9_-]{16})/)?.[1];

function linkWindow(info) {
  const text = info.invite ? inviteLink(info) : '@' + info.username;
  const input = el('input', 'field');
  input.value = text;
  input.readOnly = true;
  const copy = button('Скопировать', async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Скопировано'; }
    catch { input.select(); copy.textContent = 'Зажмите ссылку и скопируйте'; }
  });
  modal(info.invite ? 'Частная ссылка' : 'Юзернейм', input,
    el('p', 'sub', info.invite ? 'Отправьте ссылку тем, кого хотите позвать. Чтобы вступить, её можно вставить в поиск.' : 'По нему вас найдут в поиске.'), copy);
}

function joinByCode(code) {
  socket.emit('joinLink', code, res => {
    if (res.error) return modal('Не получилось', el('p', '', res.error));
    res.members?.forEach(u => people[u.id] = u);
    people[res.channel.id] = res.channel;
    chats[res.channel.id] = res.messages;
    openChat(res.channel.id);
  });
}

function channelWindow() {
  const input = el('input', 'field');
  input.placeholder = 'Название канала';
  input.maxLength = 40;
  const access = accessPicker();
  const error = el('p', 'error');
  modal('Новый канал', input, ...access.nodes, button('Создать', () =>
    socket.emit('newChannel', { name: input.value, ...access.value() }, res => {
      if (res.error) return error.textContent = res.error;
      created(res);
    })), error);
}

function groupWindow() {
  // выбирать можно из контактов и тех, с кем уже есть переписка
  socket.emit('contacts', null, contacts => {
    contacts.forEach(u => people[u.id] = u);
    const ids = [...new Set([...contacts.map(u => u.id), ...Object.keys(chats)])]
      .filter(id => id !== me.id && id !== 'archive' && id !== 'all' && people[id] && !people[id].channel && !people[id].group);
    const input = el('input', 'field');
    input.placeholder = 'Название чата';
    input.maxLength = 40;
    const list = el('div', 'pick');
    ids.forEach(id => {
      const label = el('label', ''), check = el('input', '');
      check.type = 'checkbox';
      check.value = id;
      label.append(avatarEl(id), el('span', '', title(id)), check);
      list.append(label);
    });
    const access = accessPicker();
    const error = el('p', 'error');
    const invite = ids.length ? [el('b', '', 'Участники'), list] : [];
    modal('Новый чат', input, ...access.nodes, ...invite, button('Создать', () => {
      const members = [...list.querySelectorAll('input:checked')].map(c => c.value);
      socket.emit('newGroup', { name: input.value, members, ...access.value() }, res => {
        if (res.error) return error.textContent = res.error;
        created(res);
      });
    }), error);
  });
}

function contactWindow() {
  const input = el('input', 'field');
  input.placeholder = '@юзернейм или номер телефона';
  input.maxLength = 40;
  const error = el('p', 'error');
  modal('Добавить в контакты', input, button('Добавить', () => socket.emit('addContact', input.value, res => {
    if (res.error) return error.textContent = res.error;
    people[res.user.id] = res.user;
    refreshContacts();
    modal('Контакт добавлен', el('p', '', res.user.name),
      button('Написать сообщение', () => { closeModal(); openChat(res.user.id); }));
  })), error);
}

$('fab').onclick = plusMenu;

// нажатие на название чата или канала: ссылка и выход
$('pill').onclick = () => {
  const info = people[current];
  if (!info?.group && !info?.channel) return;
  const items = [];
  if (info.invite) items.push(['Частная ссылка', () => linkWindow(info), 'copy']);
  else if (info.username) items.push(['@' + info.username, () => linkWindow(info), 'copy']);
  if (info.group) items.push(['Выйти из чата', () => socket.emit('leave', info.id, () => {}), 'exit']);
  if (items.length) sheet([...items, ['Отмена', () => {}, 'close']]);
};

// ссылку можно вставить в поиск или нажать на сообщение с ней
const plainSearch = $('search').oninput;
$('search').oninput = () => {
  const code = linkCode($('search').value);
  if (!code) return plainSearch();
  $('search').value = '';
  $('search').blur();
  joinByCode(code);
};

// @юзернеймы и частные ссылки в сообщениях можно нажимать
const mentions = /(https?:\/\/\S*?[?&]join=[A-Za-z0-9_-]{16}|(?<![\w@.\/])@[A-Za-z0-9_]{3,32})/;

function openName(name) {
  socket.emit('resolve', name, res => {
    if (res.error) return modal('Не найдено', el('p', '', res.error));
    const info = res.user || res.channel;
    if (info.id === me.id) return openProfile(true);
    people[info.id] = info;
    if (res.channel) return openChat(info.id);
    // у человека сначала показываем профиль
    const face = avatarEl(info.id);
    face.classList.add('card-ava');
    modal(info.name, face, el('p', 'sub', '@' + info.username),
      button('Написать сообщение', () => { closeModal(); openChat(info.id); }),
      button('Подарки', () => showGifts(info.id), 'link'));
  });
}

function linkify(node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType !== Node.TEXT_NODE) continue;
    const parts = child.textContent.split(mentions);
    if (parts.length === 1) continue;
    child.replaceWith(...parts.map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const link = el('span', 'mention', part);
      link.onclick = e => {
        e.stopPropagation();
        const code = linkCode(part);
        code ? joinByCode(code) : openName(part);
      };
      return link;
    }));
  }
}

const plainBubble = bubble;
bubble = function (m) {
  const d = plainBubble(m);
  linkify(d.querySelector('.time').previousSibling);
  return d;
};

// ссылка открыта в браузере: запоминаем и вступаем после входа
const opened = new URLSearchParams(location.search).get('join');
if (opened) {
  localStorage.setItem('join', opened);
  history.replaceState(null, '', location.pathname);
}
const beforeJoin = start;
start = function (res) {
  beforeJoin(res);
  const code = localStorage.getItem('join');
  if (!code) return;
  localStorage.removeItem('join');
  joinByCode(code);
};

socket.on('left', id => {
  if (current === id) history.back();
  delete chats[id];
  delete people[id];
  delete unread[id];
  renderList();
});

// замок в шапке личного чата: зашифрован он сквозным шифрованием или нет
const beforeLock = renderChat;
renderChat = function () {
  beforeLock();
  const info = people[current];
  if (current === 'archive' || !info || info.channel || info.group) return;
  $('status').textContent = (info.e2e && socket.encrypted?.() ? '🔒 ' : '🔓 ') + $('status').textContent;
};
