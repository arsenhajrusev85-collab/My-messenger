// ===== Просмотр профиля: люди, чаты и каналы =====
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .prof { position: fixed; inset: 0; z-index: 8; overflow-y: auto; background: var(--bg); color: var(--text); animation: prof-in .22s ease-out; }
    @keyframes prof-in { from { transform: translateX(40px); opacity: 0; } }
    .prof .inner { max-width: 480px; margin: 0 auto; padding-bottom: 32px; }
    .prof .head { position: relative; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 22px 16px 20px; border-radius: 0 0 32px 32px; text-align: center;
      background: linear-gradient(180deg, hsl(var(--hue) 45% 30%), hsl(var(--hue) 40% 14%)); }
    .prof .head.vip { background: radial-gradient(circle at 50% 0, #c9972b, #5a3a86 45%, #191d2b); }
    .prof .round { position: absolute; top: 14px; left: 14px; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 16px; background: #0005; color: #fff; }
    .prof .big { width: 120px; height: 120px; display: grid; place-items: center; font-size: 52px; flex: none; color: #fff; }
    .prof .big img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
    .prof .big .ic { width: 60px; height: 60px; }
    .prof h2 { margin: 6px 0 0; font-size: 23px; color: #fff; overflow-wrap: anywhere; }
    .prof .state { color: #ffffffb0; font-size: 14px; }
    .prof .acts { display: flex; gap: 8px; padding: 12px 12px 0; }
    .prof .acts button { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 4px; border-radius: 18px; background: var(--panel); color: #8fb0ff; font-size: 12px; }
    .prof .box { margin: 12px 12px 0; padding: 6px; border-radius: 22px; background: var(--panel); }
    .prof .line { display: block; width: 100%; padding: 10px 12px; border-radius: 14px; text-align: left; font-size: 16px; overflow-wrap: anywhere; white-space: pre-wrap; }
    .prof .line small { display: block; margin-top: 2px; color: var(--dim); font-size: 12px; }
    .prof .title { padding: 8px 12px; color: #8fb0ff; font-weight: 700; }
    .prof .drops { padding: 4px; }
    .prof .empty { padding: 8px 12px 14px; color: var(--dim); }
    .prof .member { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 10px; border-radius: 16px; text-align: left; }
    .prof .member .ava { width: 44px; height: 44px; flex: none; display: grid; place-items: center; }
    .prof .member .ava img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
    .prof .member small { display: block; color: var(--dim); }
    .prof.photo { display: flex; align-items: center; justify-content: center; background: #000; animation: none; }
    .prof.photo img { width: min(100%, 480px); }
    .msg .author { cursor: pointer; }
  </style>`);

  // ---------- стопка открытых страниц, «назад» на телефоне закрывает верхнюю ----------
  const pages = () => [...document.querySelectorAll('.prof')];
  let after = null;

  function push(page) {
    document.activeElement?.blur();
    history.pushState({ profile: true }, '');
    document.body.append(page);
  }

  // закрыть все страницы и только потом перейти в чат
  function leave(then) {
    const count = pages().length;
    if (!count) return then();
    after = then;
    history.go(-count);
  }

  const chatBack = onpopstate;
  onpopstate = e => {
    if (after) {
      pages().forEach(p => p.remove());
      const then = after;
      after = null;
      return then();
    }
    const top = pages().pop();
    if (top) return top.remove();
    chatBack?.(e);
  };

  const node = (tag, cls, ...children) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...children);
    return e;
  };
  const press = (cls, action, ...children) => {
    const b = node('button', cls, ...children);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  const picture = (name, size) => {
    const s = node('span', '');
    s.innerHTML = icon(name, size);
    return s.firstChild;
  };
  const isOnline = id => id === me.id || online.includes(id);

  function line(value, label, action) {
    const text = node('span', '', ...rich(value));
    const row = press('line', action || (() => {}), text, node('small', '', label));
    return row;
  }

  const copy = async (text, row) => {
    try {
      await navigator.clipboard.writeText(text);
      row.querySelector('small').textContent = 'Скопировано';
    } catch { row.querySelector('small').textContent = 'Не получилось скопировать'; }
  };

  function gifts(list, own) {
    const box = node('div', 'box', node('div', 'title', 'Подарки' + (list.length ? ' · ' + list.length : '')));
    if (!list.length) {
      box.append(node('div', 'empty', own ? 'Подарков пока нет. Откройте кейс в настройках' : 'Подарков пока нет'));
      return box;
    }
    const grid = node('div', 'drops');
    list.forEach(g => {
      const card = node('div', 'drop-card ' + g.kind, Gifts.pic(g.kind, 'pic'), node('span', '', Gifts.NAMES[g.kind]), node('b', '', '#' + g.num));
      grid.append(card);
    });
    box.append(grid);
    return box;
  }

  function draw(page, { user, channel, gifts: list, members }) {
    const info = user || channel;
    const own = info.id === me.id;
    if (!own) people[info.id] = info;
    members?.forEach(u => people[u.id] = u);

    const face = avatarEl(info.id);
    face.classList.add('big');
    if (info.avatar) face.onclick = () => {
      const img = node('img', '');
      img.src = info.avatar;
      const viewer = node('div', 'prof photo', img);
      viewer.onclick = () => history.back();
      push(viewer);
    };

    const head = node('div', 'head' + (info.premium ? ' vip' : ''),
      press('round', () => history.back(), picture('back', 22)), face,
      node('h2', '', info.name, ...(info.badge ? [' ', ...rich(info.badge)] : [])),
      node('div', 'state', user ? (isOnline(info.id) ? 'в сети' : 'не в сети')
        : (info.group ? 'чат · участников: ' : 'канал · подписчиков: ') + info.subs));
    head.style.setProperty('--hue', [...info.id].reduce((s, c) => s + c.charCodeAt(0) * 37, 0) % 360);

    // кнопки под шапкой
    const acts = node('div', 'acts');
    const act = (label, name, action) => acts.append(press('', action, picture(name, 24), label));
    if (own) act('Изменить', 'gear', () => leave(() => openProfile(true)));
    else act(user ? 'Написать' : 'Открыть', 'chat', () => leave(() => openChat(info.id)));
    if (user && !own) {
      act('Звёзды', 'star', () => giftStars(info.id));
      act('Обмен', 'swap', () => openTrade(info.id));
    }
    if (info.invite || info.username) act('Ссылка', 'copy', () => linkWindow(info));
    if (info.group) act('Выйти', 'exit', () => sheet([
      ['Выйти из чата', () => leave(() => socket.emit('leave', info.id, () => {})), 'exit'],
      ['Отмена', () => {}, 'close']
    ]));

    const about = node('div', 'box');
    if (info.username) {
      const row = line('@' + info.username, 'Юзернейм', () => copy('@' + info.username, row));
      about.append(row);
    }
    if (info.invite) {
      const row = line(inviteLink(info), 'Ссылка-приглашение', () => copy(inviteLink(info), row));
      about.append(row);
    }
    if (info.about) {
      const row = line(info.about, 'О себе');
      linkify(row.firstChild);
      about.append(row);
    }
    // номер виден только самому хозяину
    if (own) about.append(line(me.phone, 'Телефон · виден только вам'));

    const parts = [head, acts, ...(about.children.length ? [about] : [])];
    if (user) parts.push(gifts(list || [], own));
    if (members?.length) {
      const box = node('div', 'box', node('div', 'title', 'Участники'));
      members.forEach(u => {
        const ava = avatarEl(u.id);
        const name = node('span', '', u.name, node('small', '', u.id === info.owner ? 'создатель' : isOnline(u.id) ? 'в сети' : 'не в сети'));
        box.append(press('member', () => viewProfile(u.id), ava, name));
      });
      parts.push(box);
    }
    page.replaceChildren(node('div', 'inner', ...parts));
  }

  window.viewProfile = function (id) {
    if (!id || id === 'archive' || id === 'all') return;
    closeModal();
    const page = node('div', 'prof');
    push(page);
    socket.emit('view', id, res => {
      if (!page.isConnected) return;
      if (res.error) return page.replaceChildren(node('div', 'inner', node('div', 'empty', res.error),
        press('line', () => history.back(), 'Назад')));
      draw(page, res);
    });
  };

  // нажатие на название в шапке чата открывает профиль
  $('pill').onclick = () => viewProfile(current);

  // @юзернейм в сообщении: человек открывается профилем, чат и канал сразу
  openName = function (name) {
    socket.emit('resolve', name, res => {
      if (res.error) return modal('Не найдено', el('p', '', res.error));
      const info = res.user || res.channel;
      people[info.id] = info.id === me.id ? people[info.id] : info;
      if (res.channel) return leave(() => openChat(info.id));
      viewProfile(info.id);
    });
  };

  // в группе можно нажать на имя автора
  const plainBubble = bubble;
  bubble = function (m) {
    const d = plainBubble(m);
    const author = d.querySelector('.author');
    if (author && person(current).group && m.from !== me.id && author.textContent === person(m.from).name)
      author.onclick = e => { e.stopPropagation(); viewProfile(m.from); };
    return d;
  };

  const mine = press('', () => viewProfile(me.id), picture('person', 22), 'Мой профиль');
  mine.id = 'myProfileEntry';
  document.querySelector('#settingsPanel b').after(mine);
})();
