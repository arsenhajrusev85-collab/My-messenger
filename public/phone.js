// ===== Высота под клавиатуру =====
(() => {
  const view = window.visualViewport;
  if (!view) return;
  document.head.insertAdjacentHTML('beforeend', `<style>
    body { height: var(--vh, 100dvh); }
    .screen { top: var(--top, 0px); bottom: auto; height: var(--vh, 100dvh); }
  </style>`);
  const fit = () => {
    const root = document.documentElement.style;
    root.setProperty('--vh', view.height + 'px');
    root.setProperty('--top', view.offsetTop + 'px');
    const list = document.getElementById('messages');
    if (document.activeElement?.id === 'text') list.scrollTop = list.scrollHeight;
  };
  view.addEventListener('resize', fit);
  view.addEventListener('scroll', fit);
  fit();
})();

// ===== Экран ввода номера =====
(() => {
  const countries = [['Россия', '7'], ['Казахстан', '7'], ['Узбекистан', '998'], ['Кыргызстан', '996'],
    ['Таджикистан', '992'], ['Туркменистан', '993'], ['Беларусь', '375'], ['Украина', '380'],
    ['Азербайджан', '994'], ['Армения', '374'], ['Грузия', '995'], ['Молдова', '373'],
    ['Турция', '90'], ['Германия', '49'], ['США', '1']];

  document.head.insertAdjacentHTML('beforeend', `<style>
    .screen.tg { background: #212332; padding: 8px 18px 10px; gap: 0; }
    .tg > * { max-width: 360px; }
    .tg .top { text-align: right; }
    .tg .top button { font-size: 26px; padding: 4px 10px; }
    .tg h2 { font-size: 21px; margin: 8px 0; }
    .tg .box { position: relative; display: flex; align-items: center; height: 54px; flex: none;
      border: 1px solid #4d5068; border-radius: 12px; margin-top: 18px; padding: 0 14px; text-align: left; }
    .tg .phonebox { border: 2px solid #8e9ef0; }
    .tg .label { position: absolute; top: -10px; left: 12px; background: #212332; padding: 0 6px; color: #8e9ef0; font-size: 13px; }
    .tg input { min-width: 0; font-size: 18px; caret-color: #8e9ef0; }
    #cc { width: 52px; }
    #num { flex: 1; border-left: 1px solid #4d5068; padding-left: 12px; }
    .tg .next { align-self: flex-end; width: 72px; height: 72px; flex: none; border-radius: 22px;
      display: grid; place-items: center; margin-top: auto;
      background: linear-gradient(135deg, #6b8cff, #4a6ee8); box-shadow: 0 6px 18px #567bf066; }
    .tg .next:active { transform: scale(.9); }
    .tg .pad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 14px; }
    .tg .pad button { background: #313344; border-radius: 14px; height: 48px; font-size: 24px; display: flex; justify-content: space-around; align-items: center; }
    .tg .pad small { font-size: 12px; color: #85889b; width: 44px; }
    .tg .pad button:nth-child(1) { border-top-left-radius: 28px; }
    .tg .pad button:nth-child(3) { border-top-right-radius: 28px; }
    .tg .pad button:last-child { justify-content: center; border-bottom-right-radius: 28px; }
  </style>`);

  const form = document.getElementById('phoneScreen');
  form.classList.add('tg');
  form.innerHTML = `
    <div class="top"><button type="button" id="dots">⋮</button></div>
    <h2>Номер телефона</h2>
    <p class="sub">Проверьте код страны и введите свой номер телефона.</p>
    <button type="button" class="box" id="country"><span id="countryName" style="flex:1">Россия</span>›</button>
    <label class="box phonebox">
      <span class="label">Номер телефона</span>
      +<input id="cc" value="7" inputmode="none" maxlength="4">
      <input id="num" inputmode="none" maxlength="12">
      📞
    </label>
    <input type="hidden" id="phone">
    <p class="error" id="phoneError"></p>
    <button class="next"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff"
      stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M13 5l7 7-7 7"/></svg></button>
    <div class="pad"></div>
  `;

  const cc = document.getElementById('cc');
  const num = document.getElementById('num');
  const countryName = document.getElementById('countryName');
  let active = num;

  function update() {
    cc.value = cc.value.replace(/\D/g, '');
    num.value = num.value.replace(/\D/g, '');
    document.getElementById('phone').value = cc.value + num.value;
    const chosen = countries.find(c => c[0] === countryName.textContent);
    if (!chosen || chosen[1] !== cc.value)
      countryName.textContent = countries.find(c => c[1] === cc.value)?.[0] || 'Страна';
  }

  [cc, num].forEach(input => {
    input.onfocus = () => active = input;
    input.oninput = update;
  });

  const keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'],
    ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], null, ['0', '+'], ['⌫', '']];

  const pad = form.querySelector('.pad');
  keys.forEach(k => {
    if (!k) return pad.append(document.createElement('span'));
    const b = document.createElement('button');
    b.type = 'button';
    b.append(k[0]);
    if (k[0] !== '⌫') {
      const small = document.createElement('small');
      small.textContent = k[1];
      b.append(small);
    }
    b.onclick = () => {
      if (k[0] === '⌫') {
        if (!active.value && active === num) active = cc;
        active.value = active.value.slice(0, -1);
      } else if (active.value.length < active.maxLength) {
        active.value += k[0];
      }
      active.focus();
      update();
    };
    pad.append(b);
  });

  document.getElementById('country').onclick = () => sheet(countries.map(([name, code]) =>
    [`${name}  +${code}`, () => {
      countryName.textContent = name;
      cc.value = code;
      update();
      num.focus();
    }]));

  document.getElementById('dots').onclick = () => sheet([
    ['Очистить номер', () => { num.value = ''; update(); }]
  ]);

  update();
})();

// ===== Список чатов =====
(() => {
  const icon = (path, size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  const lens = icon('<circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/>');

  document.head.insertAdjacentHTML('beforeend', `<style>
    #side { background: #181818; }
    #side header { background: #181818; padding: 8px 10px 6px 22px; }
    #appName { flex: 1; font-size: 21px; }
    #tabs, #burger { display: none !important; }
    #searchBar { display: flex; align-items: center; gap: 12px; margin: 0 11px 6px; padding: 0 16px; height: 44px; flex: none; background: #282828; border-radius: 22px; color: #999; }
    #searchBar #search { flex: 1; min-width: 0; font-size: 16px; color: #fff; }
    #searchBtn { display: flex; padding: 0; color: #999; order: -1; }
    #list { padding-bottom: 96px; }
    #list .row { padding-left: 11px; height: 71px; flex: none; }
    #list .row:active, #list .row.active { background: #262626; }
    #list .ava { width: 52px; height: 52px; }
    #list .info { border: 0; padding: 0 14px 0 0; }
    #list .name { font-weight: 500; }
    #list .preview b { color: #eee; }
    #list .date.new { color: #5eb5f7; }
    #list .badge { background: #2299f0; font-weight: 600; }
    #list .dot { border-color: #181818; }
    #fab { right: 20px; bottom: 90px; width: 52px; height: 52px; border-radius: 16px; background: #229af0; display: grid; place-items: center; }
    #nav { position: absolute; left: 18px; right: 18px; bottom: 10px; display: flex; padding: 4px; background: #232323f5; border-radius: 30px; box-shadow: 0 4px 16px #000a; }
    #nav button { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; padding: 4px 0; border-radius: 26px; font-size: 12px; font-weight: 600; }
    #nav button.sel { background: #1d2b36; color: #3ca9f5; }
    #nav .count { position: absolute; top: 1px; left: 54%; background: #2299f0; color: #fff; border-radius: 10px; padding: 0 6px; font-size: 11px; }
    #nav .ava { width: 24px; height: 24px; font-size: 12px; }
  </style>`);

  // поиск отдельной строкой
  const bar = el('div', '');
  bar.id = 'searchBar';
  $('side').querySelector('header').after(bar);
  bar.append($('searchBtn'), $('search'));
  $('search').placeholder = 'Поиск чатов';
  $('search').hidden = false;

  const menu = el('button', 'icon', '⋮');
  $('side').querySelector('header').append(menu);
  menu.onclick = () => sheet([
    ['👥 Общий чат', () => openChat('all')],
    ['🗄️ Архив', () => openChat('archive')]
  ]);

  $('fab').innerHTML = icon('<path d="M12 4a8 8 0 11-4 15l-4 1 1-4a8 8 0 017-12zM12 9v6M9 12h6"/>', 28);

  const nav = el('div', '');
  nav.id = 'nav';
  $('side').append(nav);
  let section = 'chats';

  function drawNav() {
    const total = Object.values(unread).reduce((a, b) => a + b, 0);
    const items = [
      ['chats', 'Чаты', icon('<path d="M4 5h16v11H9l-5 4z"/>'), () => searchMode(false)],
      ['contacts', 'Контакты', icon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6 18q6-6 12 0"/>'), contacts],
      ['settings', 'Настройки', icon('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>'), settings],
      ['profile', 'Профиль', '', () => openProfile(true)]
    ];
    nav.replaceChildren(...items.map(([key, label, image, action]) => {
      const b = el('button', key === section ? 'sel' : '');
      if (image) b.innerHTML = image;
      else b.append(avatarEl(me.id, me.avatar, me.name));
      b.append(label);
      if (key === 'chats' && total) b.append(el('span', 'count', total));
      b.onclick = action;
      return b;
    }));
  }

  function contacts() {
    searchMode(false);
    section = 'contacts';
    drawNav();
    socket.emit('search', '', users => {
      if (section !== 'contacts') return;
      users.forEach(u => people[u.id] = u);
      found = users;
      renderList();
    });
  }

  function settings() {
    sheet([
      ['👤 Настройки профиля', () => openProfile(true)],
      ['🚪 Выйти из аккаунта', () => sheet([
        ['Да, выйти', () => $('logout').click()],
        ['Отмена', () => {}]
      ])]
    ]);
  }

  renderList = function () {
    if (!me) return;
    const when = id => chats[id]?.at(-1)?.time || 0;
    const ids = found ? found.map(u => u.id) :
      ['archive', ...Object.keys(chats).filter(id => id !== 'archive').sort((a, b) => when(b) - when(a))];

    const rows = ids.map(id => {
      const user = found?.find(u => u.id === id);
      const item = row(id, user && (user.username ? '@' + user.username : 'Написать сообщение'));
      if (unread[id]) item.querySelector('.date').classList.add('new');
      if (id === 'archive') {
        const ava = item.querySelector('.ava');
        ava.innerHTML = icon('<path d="M4 8h16v11H4zM3 4h18v4H3zM12 11v5M9.500 13.500L12 16l2.500-2.500"/>', 28);
        ava.style.background = '#424242';
      }
      return item;
    });
    if (!rows.length) rows.push(el('div', 'sub empty', 'Никого не найдено'));
    $('list').replaceChildren(...rows);
    drawNav();
  };

  searchMode = function (on) {
    $('search').value = '';
    $('searchBtn').innerHTML = on ? '✕' : lens;
    found = null;
    section = 'chats';
    renderList();
    if (on) $('search').focus();
    else $('search').blur();
  };

  let searching = false;
  $('search').onfocus = () => { searching = true; $('searchBtn').innerHTML = '✕'; nav.hidden = $('fab').hidden = true; };
  $('search').onblur = () => { searching = false; nav.hidden = $('fab').hidden = false; };
  $('searchBtn').innerHTML = lens;
  $('searchBtn').onpointerdown = e => e.preventDefault();
  $('searchBtn').onclick = () => searchMode(!searching && !$('search').value);
  $('fab').onclick = () => searchMode(true);
})();
