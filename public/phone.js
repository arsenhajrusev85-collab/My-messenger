// Поднимаем поле ввода над клавиатурой
(() => {
  const view = window.visualViewport || { height: innerHeight, offsetTop: 0, addEventListener() {} };
  const vk = navigator.virtualKeyboard;
  const touch = matchMedia('(pointer: coarse)').matches;
  let full = view.height, width = innerWidth, seen = false;

  document.head.insertAdjacentHTML('beforeend', `<style>
    body { height: var(--vh, 100dvh); }
    .screen { top: var(--top, 0px); bottom: auto; height: var(--vh, 100dvh); }
  </style>`);
  if (vk) vk.overlaysContent = true;

  function fit() {
    if (innerWidth !== width) { width = innerWidth; full = view.height; }
    const typing = document.activeElement?.id === 'text';
    if (!typing) full = Math.max(full, view.height);
    const keyboard = vk?.boundingRect.height || 0;
    if (keyboard) seen = true;

    let height = view.height;
    const shrunk = full - view.height > 150;
    if (typing && touch && !shrunk) height -= seen ? keyboard : full * 0.42;

    const root = document.documentElement.style;
    root.setProperty('--vh', height + 'px');
    root.setProperty('--top', view.offsetTop + 'px');
    const list = document.getElementById('messages');
    if (typing) list.scrollTop = list.scrollHeight;
  }

  view.addEventListener('resize', fit);
  view.addEventListener('scroll', fit);
  vk?.addEventListener('geometrychange', fit);
  document.addEventListener('focusin', () => setTimeout(fit, 350));
  document.addEventListener('focusout', () => setTimeout(fit, 100));
  document.getElementById('text').addEventListener('click', () => setTimeout(fit, 350));
  // кнопка отправки не закрывает клавиатуру
  document.querySelector('#form button:last-child').addEventListener('pointerdown', e => e.preventDefault());
  // касание переписки закрывает клавиатуру
  document.getElementById('messages').addEventListener('click', () => document.getElementById('text').blur());
  fit();
})();

// Экран ввода номера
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
