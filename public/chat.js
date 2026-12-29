let replying = null, shownChat = null;

document.head.insertAdjacentHTML('beforeend', `<style>
  .day { display: flex; flex-direction: column; gap: 6px; flex: none; }
  .daylabel { position: sticky; top: 0; z-index: 1; align-self: center; background: #1f2c3acc;
    border-radius: 14px; padding: 4px 12px; font-size: 13px; font-weight: 600; }
  .quote { border-left: 3px solid #6ab3f3; background: #0003; border-radius: 6px; padding: 3px 8px;
    margin-bottom: 4px; font-size: 13px; max-width: 260px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .quote b { display: block; color: #6ab3f3; }
  .tick { margin-left: 5px; font-size: 13px; }
  .tick.read { color: #4fc3ff; letter-spacing: -4px; margin-right: 4px; }
  #replyBar { display: flex; align-items: center; gap: 8px; padding: 6px 12px; background: #17212b; }
  #replyBar .quote { flex: 1; max-width: none; margin: 0; }
  .flash { filter: brightness(1.6); }
</style>`);

$('form').insertAdjacentHTML('beforebegin',
  '<div id="replyBar" hidden><div class="quote" id="replyText"></div><button class="icon" id="replyClose">✕</button></div>');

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
  const foot = el('div', 'time', new Date(m.time).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }));
  if (mine && current !== 'archive') foot.append(el('span', 'tick' + (m.read ? ' read' : ''), m.read ? '✓✓' : '✓'));
  d.append(el('div', '', m.text), foot);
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
    (u.username ? '@' + u.username + ' · ' : '') + (online.includes(current) ? 'в сети' : 'не в сети');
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
