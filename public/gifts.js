// ===== Подарки (NFT) и кейсы =====
(() => {
  const NAMES = { sock: 'Носок Деда Мороза', bag: 'Мешок с подарками', bear: 'Плюшевый мишка', dog: 'Крутой пёс', unicorn: 'Неоновый единорог' };
  // как выглядит ящик каждого кейса и как он называется в инвентаре
  const CRATES = { xmas: { art: 'crate', name: 'Ящик 2027' }, animal: { art: 'zoo', name: 'Animal ящик' } };

  // свои анимированные рисунки; модельки берутся из art.js
  const { body, spark, flake } = XArt;
  const frame = (kind, inner) => `<svg viewBox="0 0 100 100" class="art ${kind}">${inner}</svg>`;
  const ART = {
    sock: () => frame('sock', `<g class="swing">${body('sock')}</g>${spark(11, 30, 6, 'twinkle', '#ffe9a8')}${spark(91, 52, 7, 'twinkle late')}${spark(16, 10, 4, 'twinkle later')}<g class="twinkle late">${flake(90, 84, 6, '#cfe6ff', 1.2)}</g>`),
    bag: () => frame('bag', `${body('bag')}${spark(9, 18, 6, 'twinkle', '#ffe9a8')}${spark(93, 45, 5, 'twinkle late', '#ffe9a8')}${spark(89, 10, 7, 'twinkle later')}${spark(6, 52, 4, 'twinkle late')}`),
    crate: () => frame('crate', `<g class="breathe">${body('crate')}</g>${spark(7, 40, 5, 'twinkle', '#ffe9a8')}${spark(94, 60, 5, 'twinkle late')}`),
    zoo: () => frame('zoo', `<g class="breathe">${body('zoo')}</g>${spark(7, 40, 5, 'twinkle', '#8ff3ff')}${spark(94, 60, 5, 'twinkle late', '#ff9df0')}`),
    bear: () => frame('bear', `<g class="breathe">${body('bear')}</g>${spark(8, 40, 5, 'twinkle', '#ffe9a8')}${spark(93, 45, 6, 'twinkle late')}${spark(90, 8, 4, 'twinkle later', '#ffe9a8')}`),
    dog: () => frame('dog', `<g class="breathe">${body('dog')}</g>${spark(9, 18, 6, 'twinkle', '#ffe9a8')}${spark(92, 66, 6, 'twinkle late', '#ffe9a8')}${spark(8, 78, 4, 'twinkle later')}`),
    unicorn: () => frame('unicorn', `<g class="breathe">${body('unicorn')}</g>${spark(10, 20, 6, 'twinkle', '#8ff3ff')}${spark(91, 30, 5, 'twinkle late', '#ff9df0')}${spark(86, 8, 4, 'twinkle later')}`),
    stars: () => frame('stars', `<g class="breathe">${body('star')}</g>${spark(12, 18, 6, 'twinkle', '#ffe9a8')}${spark(88, 80, 5, 'twinkle late', '#ffe9a8')}${spark(86, 14, 4, 'twinkle later')}`)
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .art { width: 100%; height: 100%; display: block; overflow: visible; }
    .art .swing, .art .hop, .art .breathe, .art .twinkle { transform-box: fill-box; }
    .art .swing { transform-origin: 50% 0; animation: swing 2.4s ease-in-out infinite; }
    .art .hop { animation: hop 1.6s ease-in-out infinite; }
    .art .breathe { transform-origin: 50% 100%; animation: breathe 1.6s ease-in-out infinite; }
    .art .twinkle { transform-origin: center; animation: twinkle 1.8s ease-in-out infinite; }
    .art .late { animation-delay: -.6s; } .art .later { animation-delay: -1.2s; }
    .art .hop.late { animation-delay: -.5s; } .art .hop.later { animation-delay: -1s; }
    @keyframes swing { 0%, 100% { transform: rotate(-9deg); } 50% { transform: rotate(9deg); } }
    @keyframes hop { 0%, 100% { transform: translateY(2px); } 50% { transform: translateY(-9px); } }
    @keyframes breathe { 50% { transform: scale(1.04, .97); } }
    @keyframes twinkle { 50% { opacity: .25; transform: scale(.6); } }
    #modal .card.xmas { background: radial-gradient(circle at 50% 0, #1f6b45, #0f2d22 45%, #2a0f16); border-color: #c9a227; }
    .xmas h3 { color: #ffe9a8; font-size: 20px; }
    .art .glow { transform-origin: center; animation: twinkle 2.2s ease-in-out infinite; }
    .art .glow { transform-box: fill-box; }
    #modal .card.zoo { background: radial-gradient(circle at 50% 0, #4b2a9a, #1c1240 45%, #07222b); border-color: #33e0d0; box-shadow: 0 0 24px #33e0d044; }
    .zoo h3 { color: #8ff3ff; font-size: 20px; }
    .drop-card.unicorn { border-color: #35eaff; box-shadow: 0 0 16px #35eaff66; }
    .drop-card.dog { border-color: #ffd54a; box-shadow: 0 0 16px #ffd54a66; }
    .garland-line { display: flex; flex: none; justify-content: space-between; border-top: 4px dotted #2f9c63; }
    .garland-line i { --c: #ff3b48; width: 10px; height: 14px; border-radius: 50%; background: radial-gradient(circle at 38% 32%, #fff, var(--c) 70%); box-shadow: 0 0 10px var(--c); animation: blink 1.4s ease-in-out infinite; }
    .garland-line i:nth-child(3n+2) { --c: #ffc21f; animation-delay: -.5s; }
    .garland-line i:nth-child(3n) { --c: #2a8cf0; animation-delay: -1s; }
    @keyframes blink { 50% { opacity: .35; } }
    .drops { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .drop-card { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 6px; border-radius: 18px; background: #0006; border: 2px solid #ffffff22; text-align: center; font-size: 12px; }
    .drop-card .pic { width: 64px; height: 64px; }
    .drop-card.bag { border-color: #ffd54a; box-shadow: 0 0 16px #ffd54a66; }
    .drop-card b { color: #ffe9a8; font-size: 13px; }
    .reel { position: relative; flex: none; height: 100px; overflow: hidden; border-radius: 18px; background: #0007; }
    .reel .strip { display: flex; gap: 8px; padding: 10px 0; position: absolute; left: 50%; margin-left: -40px; transition: transform 4s cubic-bezier(.12,.7,.15,1); }
    .reel .cell { width: 80px; height: 80px; flex: none; padding: 8px; box-sizing: border-box; border-radius: 14px; background: #ffffff14; }
    .reel::after { content: ''; position: absolute; top: 0; bottom: 0; left: 50%; width: 3px; margin-left: -1px; background: #ffd54a; }
    .won { width: 150px; height: 150px; align-self: center; flex: none; }
    #modal .keep { flex: none; height: auto; min-height: 48px; display: block; text-align: center; }
  </style>`);

  const pic = (kind, cls) => {
    const box = el('div', cls);
    box.innerHTML = ART[kind]();
    return box;
  };
  const xmas = () => {
    document.querySelector('#modal .card').classList.add('xmas');
    const line = el('div', 'garland-line');
    for (let i = 0; i < 11; i++) line.append(el('i', ''));
    document.querySelector('#modal .card').prepend(line);
  };

  const theme = kind => {
    if (kind === 'xmas') return xmas();
    document.querySelector('#modal .card').classList.add('zoo');
  };

  // список всех кейсов
  function casesMenu() {
    socket.emit('cases', null, list => {
      const grid = el('div', 'drops');
      list.forEach(c => {
        const card = el('button', 'drop-card ' + CRATES[c.id].art);
        card.type = 'button';
        card.append(pic(CRATES[c.id].art, 'pic'), el('span', '', c.name), richEl('b', '', c.price + ' :star:'));
        card.onclick = () => caseWindow(c.id);
        grid.append(card);
      });
      modal('Кейсы', grid);
    });
  }

  function caseWindow(kind) {
    socket.emit('case', kind, info => {
      const drops = el('div', 'drops');
      // редкие подарки в конце ряда не теряются: порядок по убыванию шанса
      Object.entries(info.odds).sort((a, b) => (a[0] === 'stars') - (b[0] === 'stars') || b[1] - a[1]).forEach(([drop, chance]) => {
        const card = el('div', 'drop-card ' + drop);
        card.append(pic(drop, 'pic'), richEl('span', '', drop === 'stars' ? info.refund + ' :star: назад' : NAMES[drop]), el('b', '', chance + '%'));
        drops.append(card);
      });
      // четыре варианта ровнее смотрятся квадратом
      if (drops.children.length === 4) drops.style.gridTemplateColumns = '1fr 1fr';
      const error = el('p', 'error');
      let busy = false; // двойное нажатие не должно купить два ящика
      const buy = (thenOpen) => {
        if (busy) return;
        busy = true;
        socket.emit('buyCase', info.id, res => {
          busy = false;
          if (res.error) return error.textContent = res.error;
          me.stars = res.stars;
          thenOpen ? openStored(info) : caseWindow(info.id);
        });
      };
      const open = button('', () => buy(true));
      open.append(...rich('Купить и открыть за ' + info.price + ' :star:'));
      const keep = button('', () => buy(false), 'choice keep');
      keep.append(...rich('Купить в инвентарь за ' + info.price + ' :star:'));
      const stored = info.have ? [button('Открыть из инвентаря (' + info.have + ')', () => openStored(info))] : [];
      modal(info.name, drops, richEl('p', 'sub', 'У вас :star: ' + (me.stars || 0)), ...stored, open, keep, error);
      theme(info.id);
    });
  }

  // открыть ящик, который уже лежит в инвентаре
  let opening = false;
  function openStored(info) {
    if (opening) return;
    opening = true;
    socket.emit('openCase', info.id, res => {
      opening = false;
      if (res.error) return modal('Ящик не открылся', el('p', 'sub', res.error));
      me.stars = res.stars;
      spin(res, info);
    });
  }

  function spin(res, info) {
    const reel = el('div', 'reel'), strip = el('div', 'strip');
    // лента наполняется по настоящим шансам, без приманок рядом с выигрышем
    const random = () => {
      let n = Math.random() * 100;
      return Object.keys(info.odds).find(drop => (n -= info.odds[drop]) < 0) || Object.keys(info.odds)[0];
    };
    const items = Array.from({ length: 34 }, (_, i) => i === 30 ? res.won : random());
    items.forEach(kind => strip.append(pic(kind, 'cell')));
    reel.append(strip);
    modal(info.name, reel);
    theme(info.id);
    requestAnimationFrame(() => requestAnimationFrame(() => strip.style.transform = `translateX(${-30 * 88}px)`));
    setTimeout(() => {
      if (!reel.isConnected) return; // окно уже закрыли, подарок всё равно сохранён
      const name = res.won === 'stars' ? info.refund + ' :star: возвращено' : NAMES[res.won] + ' #' + res.num;
      modal(res.won === 'stars' ? 'Подарок не выпал' : 'Ваш подарок!', pic(res.won, 'won'), richEl('h3', '', name),
        richEl('p', 'sub', 'У вас :star: ' + me.stars), button('Ещё раз', () => caseWindow(info.id)));
      theme(info.id);
    }, 4300);
  }

  window.showGifts = function (id) {
    socket.emit('gifts', id, list => {
      const grid = el('div', 'drops');
      list.forEach(g => {
        const card = el('div', 'drop-card ' + g.kind);
        card.append(pic(g.kind, 'pic'), el('span', '', NAMES[g.kind]), el('b', '', '#' + g.num));
        grid.append(card);
      });
      const mine = id === me.id;
      modal(mine ? 'Мои подарки' : 'Подарки: ' + title(id),
        list.length ? grid : el('p', 'sub', mine ? 'Подарков пока нет. Откройте кейс!' : 'У пользователя пока нет подарков'),
        ...(mine ? [button('Открыть кейс', casesMenu)] : []));
    });
  };

  window.Gifts = { NAMES, CRATES, pic, casesMenu, openStored: kind => socket.emit('case', kind, openStored) };

  const entry = (id, label, name, action) => {
    const b = el('button', '');
    b.type = 'button';
    b.id = id;
    b.innerHTML = icon(name, 22);
    b.append(label);
    b.onclick = action;
    return b;
  };
  document.getElementById('starsEntry').after(
    entry('giftsEntry', 'Подарки', 'gift', () => showGifts(me.id)),
    entry('casesEntry', 'Кейсы', 'gift', casesMenu));
})();
