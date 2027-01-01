// ===== Выбор сообщений долгим нажатием: ответить, переслать, скопировать, удалить =====
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    #messages .msg { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }

    /* цитата в ответе: цветная полоска, имя и текст */
    #chat .msg .quote, #chat #replyBar .quote { border-left: 4px solid var(--c, #9fd6ff); border-radius: 10px; padding: 5px 10px; font-size: 14px; line-height: 1.35;
      background: color-mix(in srgb, var(--c, #9fd6ff) 18%, transparent); cursor: pointer; }
    #chat .quote b { color: var(--c, #9fd6ff); font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
    #chat .msg .quote { min-width: 130px; margin: 1px -4px 5px; }
    #replyBar > .ic { flex: none; color: #8fb0ff; }

    /* режим выбора */
    #chat.selecting #form, #chat.selecting #replyBar, #chat.selecting #emoji { display: none !important; }
    #chat.selecting #messages { padding-left: 44px; }
    #chat.selecting .msg { cursor: pointer; }
    #chat.selecting .msg::before { content: ''; position: absolute; left: 10px; width: 24px; height: 24px; margin-top: 4px; box-sizing: border-box; border: 2px solid #fff; border-radius: 50%; }
    #chat.selecting .msg.sel::before { border-color: #fff; background: #4fbf45 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 13l4 4 10-10'/%3E%3C/svg%3E") center / 16px no-repeat; }
    #chat.selecting .msg.sel { outline: 2px solid #5fd06a; outline-offset: 1px; filter: none; }
    #selTop { position: absolute; top: 0; left: 0; right: 0; z-index: 4; display: flex; gap: 8px; padding: 8px; background: linear-gradient(var(--bg) 70%, transparent); }
    #selTop > * { height: 48px; border-radius: 22px; background: var(--panel); border: 1px solid var(--line); box-shadow: 0 2px 10px #0008; }
    #selTop button { color: #fff; }
    #selTop .x { width: 48px; flex: none; display: grid; place-items: center; }
    #selTop b { flex: 1; min-width: 0; display: flex; align-items: center; padding: 0 16px; font-size: 17px; white-space: nowrap; }
    #selTop .tools { display: flex; flex: none; padding: 0 4px; }
    #selTop .tools button { width: 44px; display: grid; place-items: center; }
    #selBottom { display: flex; flex: none; gap: 10px; margin: 6px 8px 8px; }
    #selBottom button { flex: 1; height: 52px; display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: 26px; background: var(--panel); border: 1px solid var(--line); color: #fff; font-size: 16px; font-weight: 600; }
    #selBottom button:disabled { opacity: .4; }
  </style>`);

  const chatBox = $('chat'), list = $('messages');
  const picked = new Set();
  let top = null, bottom = null, then = null;

  const press = (label, name, action, text) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = label;
    b.innerHTML = icon(name, 22);
    if (text) b.prepend(label);
    b.onpointerdown = e => e.preventDefault();
    b.onclick = action;
    return b;
  };

  // выбранные сообщения в том порядке, в каком они идут в чате
  const chosen = () => (chats[current] || []).filter(m => picked.has(m.id));
  const channel = () => people[current]?.channel ? people[current] : null;
  const canWrite = () => !channel() || channel().owner === me.id;
  const canDelete = m => current === 'archive' || (channel() ? channel().owner === me.id : m.from === me.id);

  function paint() {
    list.querySelectorAll('.msg').forEach(d => d.classList.toggle('sel', picked.has(d.dataset.id)));
    const items = chosen();
    const x = press('Отмена', 'close', () => close());
    x.className = 'x';
    const count = document.createElement('b');
    count.textContent = 'Выбрано ' + items.length;
    const tools = document.createElement('div');
    tools.className = 'tools';
    tools.append(press('Копировать', 'copy', copy), press('Переслать', 'forward', forward));
    if (items.every(canDelete)) tools.append(press('Удалить', 'trash', erase));
    top.replaceChildren(x, count, tools);

    const reply = press('Ответить', 'reply', () => { const m = chosen()[0]; close(() => setReply(m)); }, true);
    reply.disabled = items.length !== 1 || !canWrite(); // ответить можно на одно сообщение
    bottom.replaceChildren(reply, press('Переслать', 'forward', forward, true));
  }

  function open(id) {
    picked.add(id);
    top = Object.assign(document.createElement('div'), { id: 'selTop' });
    bottom = Object.assign(document.createElement('div'), { id: 'selBottom' });
    chatBox.append(top, bottom);
    $('emoji').hidden = true;
    $('text').blur();
    chatBox.classList.add('selecting');
    history.pushState({ select: true }, '');
    paint();
  }

  function clear() {
    picked.clear();
    top?.remove();
    bottom?.remove();
    top = bottom = null;
    chatBox.classList.remove('selecting');
    list.querySelectorAll('.msg.sel').forEach(d => d.classList.remove('sel'));
  }

  // выйти из выбора, а потом сделать next
  function close(next) {
    if (!top) return next?.();
    clear();
    then = next || (() => {});
    history.back();
  }

  const goBack = onpopstate;
  onpopstate = e => {
    if (then) {
      const next = then;
      then = null;
      return next();
    }
    if (top) return clear(); // треугольник «назад» сначала снимает выбор
    goBack?.(e);
  };

  function toggle(id) {
    picked.has(id) ? picked.delete(id) : picked.add(id);
    picked.size ? paint() : close();
  }

  function copy() {
    const text = chosen().map(m => m.text).join('\n');
    close(async () => {
      try { await navigator.clipboard.writeText(text); }
      catch { alert('Не получилось скопировать'); }
    });
  }

  function forward() {
    const items = chosen().map(m => ({ text: m.text, author: m.fwd || authorName(m) }));
    // в чужие каналы писать нельзя, поэтому их в списке нет
    const targets = Object.keys(chats).filter(id => id !== 'archive' && !(people[id]?.channel && people[id].owner !== me.id));
    const send = id => close(() => {
      items.forEach(m => socket.emit('send', { to: id, text: m.text, fwd: m.author }));
      openChat(id);
    });
    sheet([
      ['Архив', () => close(() => items.forEach(m => addArchive(m.text, m.author))), 'archive'],
      ...targets.map(id => [title(id), () => send(id), people[id]?.group ? 'people' : 'chat']),
      ['Отмена', () => {}, 'close']
    ]);
  }

  function erase() {
    const items = chosen();
    sheet([
      [current === 'archive' ? 'Удалить' : 'Удалить у всех', () => close(() => items.forEach(remove)), 'trash'],
      ['Отмена', () => {}, 'close']
    ]);
  }

  // ---------- долгое нажатие ----------
  let timer = 0, from = null, swallow = false;
  const stop = () => clearTimeout(timer);
  const hold = d => {
    stop();
    if (top || !d.isConnected) return;
    swallow = true; // отпускание пальца не должно ничего нажать
    navigator.vibrate?.(15);
    open(d.dataset.id);
  };

  list.addEventListener('pointerdown', e => {
    swallow = false;
    const d = e.target.closest('.msg');
    stop();
    if (!d || top || e.button) return;
    from = [e.clientX, e.clientY];
    timer = setTimeout(() => hold(d), 450);
  });
  list.addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) stop(); });
  ['pointerup', 'pointercancel'].forEach(type => list.addEventListener(type, stop));
  list.addEventListener('contextmenu', e => {
    const d = e.target.closest('.msg');
    if (!d) return;
    e.preventDefault();
    if (!top) hold(d);
  });
  // пока идёт выбор, нажатие только отмечает сообщение
  list.addEventListener('click', e => {
    const d = e.target.closest('.msg');
    if (!swallow && !top) return;
    e.stopPropagation();
    e.preventDefault();
    if (swallow) swallow = false;
    else if (d) toggle(d.dataset.id);
  }, true);

  // ---------- цитата ----------
  const color = id => `hsl(${[...id].reduce((s, c) => s + c.charCodeAt(0) * 37, 0) % 360} 85% 74%)`;

  const plainBubble = bubble;
  bubble = function (m) {
    const d = plainBubble(m);
    d.onclick = null; // меню открывается долгим нажатием
    const original = m.reply && chats[current]?.find(x => x.id === m.reply);
    if (original) d.querySelector('.quote').style.setProperty('--c', m.from === me.id ? '#fff' : color(original.from));
    return d;
  };

  $('replyBar').insertAdjacentHTML('afterbegin', icon('reply', 24));
  const plainReply = setReply;
  setReply = function (m) {
    plainReply(m);
    if (m) $('replyText').style.setProperty('--c', color(m.from));
  };

  const plainRender = renderChat;
  renderChat = function () {
    plainRender();
    if (!top) return;
    // удалённые у нас на глазах сообщения выбранными не остаются
    const ids = new Set((chats[current] || []).map(m => m.id));
    picked.forEach(id => ids.has(id) || picked.delete(id));
    picked.size ? paint() : close();
  };
})();
