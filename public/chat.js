let replying = null, shownChat = null;

const svg = (path, size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
const icons = {
  back: svg('<path d="M20 12H4M11 5l-7 7 7 7"/>'),
  send: svg('<path d="M12 20V4M5 11l7-7 7 7"/>'),
  smile: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14q4 4 8 0M9 9v1M15 9v1"/>', 28),
  clip: svg('<path d="M20 11l-8 8a5 5 0 01-7-7l9-9a3.500 3.500 0 015 5l-9 9a2 2 0 01-3-3l8-8"/>', 28),
  mark: svg('<path d="M6 3h12v18l-6-4-6 4z"/>', 26),
  one: svg('<path d="M5 13l4 4L19 7"/>', 16),
  two: svg('<path d="M1 13l4 4L15 7M11 16l1 1L22 7"/>', 16)
};

const wallpaper = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" fill="none" stroke="#6c6c9c" stroke-opacity=".22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
<path d="M20 15l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/><circle cx="100" cy="30" r="14"/><path d="M93 33q7 7 14 0"/>
<path d="M140 80c-8-14-28-2 0 18 28-20 8-32 0-18z"/><path d="M15 100l45-18-15 42-8-17z"/><path d="M85 120h30v18a15 15 0 01-30 0zM115 125h8v10h-8"/>
<circle cx="75" cy="75" r="4"/><path d="M135 20l12 12m0-12l-12 12M45 145q10-12 20 0t20 0"/></svg>`);

document.head.insertAdjacentHTML('beforeend', `<style>
  [hidden] { display: none !important; }
  #chat { position: relative; background: #05050a url("data:image/svg+xml,${wallpaper}"); }
  #chat header { position: absolute; top: 0; left: 0; right: 0; z-index: 3; background: none; padding: 8px; gap: 8px; }
  #back, #pill { background: #1c1c1ef2; box-shadow: 0 2px 8px #0008; }
  #back { width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; }
  #pill { flex: 1; min-width: 0; height: 48px; border-radius: 24px; display: flex; align-items: center; gap: 10px; padding: 0 14px 0 4px; }
  #pill .ava { width: 40px; height: 40px; font-size: 18px; }
  #title { font-weight: 600; line-height: 1.2; }
  #status { font-size: 13px; }
  #title, #status { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #messages { flex: 1; min-height: 0; padding: 66px 8px 6px; gap: 4px; }
  .day { display: flex; flex-direction: column; gap: 3px; flex: none; }
  .day:first-child { margin-top: auto; }
  .daylabel { position: sticky; top: 0; z-index: 1; align-self: center; background: #1c1c1ee6; border-radius: 14px; padding: 3px 11px; margin: 5px 0; font-size: 13px; font-weight: 600; }
  .msg { flex: none; background: #212123; border-radius: 18px 18px 18px 6px; padding: 7px 12px; max-width: 82%; }
  .msg.mine { background: linear-gradient(#a23ca8, #7a4bd6, #2b8be6) fixed; border-radius: 18px 18px 6px 18px; }
  .msg .time { float: right; margin: 7px -3px -3px 10px; display: flex; align-items: center; gap: 3px; font-size: 11px; color: #ffffffb0; line-height: 14px; }
  .tick.read { color: #7fe3ff; }
  .msg .author { color: #8fd0ff; font-size: 13px; }
  .quote { border-left: 3px solid #9fd6ff; background: #0003; border-radius: 6px; padding: 3px 8px; margin-bottom: 4px; font-size: 13px; max-width: 260px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .quote b { display: block; color: #bfe4ff; }
  .flash { filter: brightness(1.6); }
  #form { margin: 6px 8px 8px; padding: 4px; gap: 2px; background: #1c1c1e; border-radius: 26px; align-items: flex-end; flex: none; }
  #form #text { flex: 1; min-width: 0; height: 44px; padding: 10px 4px; background: none; border: 0; }
  #form button { width: 44px; height: 44px; flex: none; display: grid; place-items: center; color: #8e8e93; padding: 0; }
  #form #send { background: #229af0; color: #fff; border-radius: 50%; }
  #replyBar { display: flex; align-items: center; gap: 8px; margin: 0 8px; padding: 6px 10px; background: #1c1c1e; border-radius: 16px; flex: none; }
  #replyBar .quote { flex: 1; min-width: 0; max-width: none; margin: 0; }
  #emoji { display: flex; flex-wrap: wrap; justify-content: center; margin: 0 8px; background: #1c1c1e; border-radius: 16px; flex: none; }
  #emoji button { font-size: 26px; padding: 6px; }
</style>`);

// Шапка
const titleBox = $('title').parentElement;
const pill = el('div', '');
pill.id = 'pill';
titleBox.before(pill);
pill.append(el('div', 'ava'), titleBox);
titleBox.style.cssText = 'flex:1;min-width:0';
$('back').innerHTML = icons.back;

// Поле ввода
const sendButton = $('form').querySelector('button:not([type])');
sendButton.id = 'send';
sendButton.innerHTML = icons.send;
$('paste').innerHTML = icons.clip;
$('paste').title = 'Вставить из буфера';
$('text').before(Object.assign(el('button', ''), { type: 'button', id: 'smile', innerHTML: icons.smile }));
$('text').after($('paste'));

$('form').insertAdjacentHTML('beforebegin',
  '<div id="emoji" hidden></div><div id="replyBar" hidden><div class="quote" id="replyText"></div><button type="button" class="icon" id="replyClose">✕</button></div>');

for (const e of ['😀', '😂', '😍', '😊', '😎', '🤔', '😢', '😡', '👍', '👎', '🙏', '👏', '🔥', '❤️', '🎉', '💯']) {
  const b = el('button', '', e);
  b.type = 'button';
  b.onpointerdown = ev => ev.preventDefault();
  b.onclick = () => $('text').setRangeText(e, $('text').selectionStart, $('text').selectionEnd, 'end');
  $('emoji').append(b);
}
$('smile').onpointerdown = e => e.preventDefault();
$('smile').onclick = () => $('emoji').hidden = !$('emoji').hidden;
sendButton.onpointerdown = e => e.preventDefault();

const authorName = m => m.from === me.id ? me.name : person(m.from).name;

function setReply(m) {
  replying = m;
  $('replyBar').hidden = !m;
  if (!m) return;
  $('replyText').replaceChildren(el('b', '', authorName(m)), m.text);
  $('text').focus();
}
$('replyClose').onclick = () => setReply(null);

function dayName(t) {
  const d = new Date(t), now = new Date();
  const start = x => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const days = Math.round((start(now) - start(d)) / 86400000);
  if (days === 0) return 'Сегодня';
  if (days === 1) return 'Вчера';
  if (days < 7) return ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'][d.getDay()];
  const options = { day: 'numeric', month: 'long' };
  if (d.getFullYear() !== now.getFullYear()) options.year = 'numeric';
  return d.toLocaleDateString('ru', options);
}

function markRead() {
  if (!current || current === 'archive' || document.visibilityState !== 'visible' || !socket.connected) return;
  const fresh = (chats[current] || []).filter(m => m.from !== me.id && !m.read);
  if (!fresh.length) return;
  fresh.forEach(m => m.read = true);
  socket.emit('read', current);
}

function bubble(m) {
  const mine = m.from === me.id;
  const d = el('div', 'msg' + (mine ? ' mine' : ''));
  d.dataset.id = m.id;
  if (current === 'all' && !mine) d.append(el('div', 'author', person(m.from).name));
  if (m.fwd) d.append(el('div', 'author', '↪ Переслано от ' + m.fwd));
  if (m.reply) {
    const original = chats[current].find(x => x.id === m.reply);
    const q = el('div', 'quote');
    if (original) q.append(el('b', '', authorName(original)), original.text);
    else q.textContent = 'Сообщение удалено';
    q.onclick = e => {
      e.stopPropagation();
      const target = [...$('messages').querySelectorAll('.msg')].find(x => x.dataset.id === m.reply);
      if (!target) return;
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      target.classList.add('flash');
      setTimeout(() => target.classList.remove('flash'), 1000);
    };
    d.append(q);
  }
  const foot = el('span', 'time', new Date(m.time).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }));
  if (mine) {
    const read = m.read && current !== 'archive';
    const tick = el('span', 'tick' + (read ? ' read' : ''));
    tick.innerHTML = m.read || current === 'archive' ? icons.two : icons.one;
    foot.append(tick);
  }
  d.append(el('span', '', m.text), foot);
  d.onclick = () => actions(m);
  return d;
}

renderChat = function () {
  const list = $('messages');
  const top = list.scrollTop;
  const stick = shownChat !== current || list.scrollHeight - top - list.clientHeight < 80;
  shownChat = current;

  const u = person(current);
  $('title').textContent = title(current);
  $('status').textContent = current === 'archive' ? 'видно только вам' :
    current === 'all' ? 'участников онлайн: ' + online.length :
    (online.includes(current) ? 'в сети' : 'не в сети') + (u.username ? ' · @' + u.username : '');
  const ava = avatarEl(current);
  if (current === 'archive') {
    ava.innerHTML = icons.mark;
    ava.style.background = '#2b8be6';
  }
  pill.firstChild.replaceWith(ava);
  $('paste').hidden = current !== 'archive';

  const days = [];
  let lastDay = '';
  for (const m of chats[current] || []) {
    m.id ||= crypto.randomUUID();
    const key = new Date(m.time).toDateString();
    if (key !== lastDay) {
      lastDay = key;
      const group = el('div', 'day');
      group.append(el('div', 'daylabel', dayName(m.time)));
      days.push(group);
    }
    days.at(-1).append(bubble(m));
  }
  list.replaceChildren(...days);
  list.scrollTop = stick ? list.scrollHeight : top;
  markRead();
};

function remove(m) {
  if (current === 'archive') {
    chats.archive.splice(chats.archive.indexOf(m), 1);
    saveArchive();
    renderList();
    renderChat();
  } else {
    socket.emit('delete', { chat: current, id: m.id });
  }
}

actions = function (m) {
  const author = m.fwd || authorName(m);
  const items = [
    ['↩️ Ответить', () => setReply(m)],
    ['📄 Копировать', () => navigator.clipboard.writeText(m.text)],
    ['🗄️ Переслать в Архив', () => addArchive(m.text, author)],
    ['↪ Переслать в чат…', () => sheet(Object.keys(chats).filter(id => id !== 'archive')
      .map(id => [title(id), () => { socket.emit('send', { to: id, text: m.text, fwd: author }); openChat(id); }]))]
  ];
  if (current === 'archive') items.push(['🗑️ Удалить', () => remove(m)]);
  else if (m.from === me.id) items.push(['🗑️ Удалить', () => sheet([
    ['🗑️ Удалить у всех', () => remove(m)],
    ['Отмена', () => {}]
  ])]);
  sheet(items);
};

const openChatBase = openChat;
openChat = function (id) {
  setReply(null);
  $('emoji').hidden = true;
  shownChat = null;
  openChatBase(id);
};

$('form').onsubmit = e => {
  e.preventDefault();
  const text = $('text').value.trim();
  if (!text || (current !== 'archive' && !socket.connected)) return;
  const reply = replying?.id;
  if (current === 'archive') {
    chats.archive.push({ id: crypto.randomUUID(), from: me.id, text, time: Date.now(), reply });
    saveArchive();
    renderList();
  } else {
    socket.emit('send', { to: current, text, reply });
  }
  setReply(null);
  $('text').value = '';
  $('text').focus();
  shownChat = null;
  renderChat();
};

socket.on('deleted', ({ chat, id }) => {
  if (!chats[chat]) return;
  chats[chat] = chats[chat].filter(m => m.id !== id);
  if (replying?.id === id) setReply(null);
  renderList();
  if (chat === current) renderChat();
});

socket.on('read', ({ chat, reader }) => {
  (chats[chat] || []).forEach(m => { if (m.from !== reader) m.read = true; });
  if (chat === current) renderChat();
});

document.addEventListener('visibilitychange', markRead);
