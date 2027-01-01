// ===== Подарки (NFT) и кейсы =====
(() => {
  const NAMES = { sock: 'Носок Деда Мороза', bag: 'Мешок с подарками' };

  // свои анимированные рисунки; модельки берутся из art.js
  const { body, spark, flake } = XArt;
  const frame = (kind, inner) => `<svg viewBox="0 0 100 100" class="art ${kind}">${inner}</svg>`;
  const ART = {
    sock: () => frame('sock', `<g class="swing">${body('sock')}</g>${spark(11, 30, 6, 'twinkle', '#ffe9a8')}${spark(91, 52, 7, 'twinkle late')}${spark(16, 10, 4, 'twinkle later')}<g class="twinkle late">${flake(90, 84, 6, '#cfe6ff', 1.2)}</g>`),
    bag: () => frame('bag', `${body('bag')}${spark(9, 18, 6, 'twinkle', '#ffe9a8')}${spark(93, 45, 5, 'twinkle late', '#ffe9a8')}${spark(89, 10, 7, 'twinkle later')}${spark(6, 52, 4, 'twinkle late')}`),
    crate: () => frame('crate', `<g class="breathe">${body('crate')}</g>${spark(7, 40, 5, 'twinkle', '#ffe9a8')}${spark(94, 60, 5, 'twinkle late')}`),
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

  function caseWindow() {
    socket.emit('case', null, info => {
      const drops = el('div', 'drops');
      [['sock', NAMES.sock, info.odds.sock], ['bag', NAMES.bag, info.odds.bag], ['stars', info.refund + ' :star: назад', info.odds.stars]].forEach(([kind, name, chance]) => {
        const card = el('div', 'drop-card ' + kind);
        card.append(pic(kind, 'pic'), richEl('span', '', name), el('b', '', chance + '%'));
        drops.append(card);
      });
      const error = el('p', 'error');
      let busy = false; // двойное нажатие не должно купить два ящика
      const buy = (thenOpen) => {
        if (busy) return;
        busy = true;
        socket.emit('buyCase', null, res => {
          busy = false;
          if (res.error) return error.textContent = res.error;
          me.stars = res.stars;
          thenOpen ? openStored(info) : caseWindow();
        });
      };
      const open = button('', () => buy(true));
      open.append(...rich('Купить и открыть за ' + info.price + ' :star:'));
      const keep = button('', () => buy(false), 'choice keep');
      keep.append(...rich('Купить в инвентарь за ' + info.price + ' :star:'));
      const stored = info.have ? [button('Открыть из инвентаря (' + info.have + ')', () => openStored(info))] : [];
      modal(info.name, drops, richEl('p', 'sub', 'У вас :star: ' + (me.stars || 0)), ...stored, open, keep, error);
      xmas();
    });
  }

  // открыть ящик, который уже лежит в инвентаре
  let opening = false;
  function openStored(info) {
    if (opening) return;
    opening = true;
    socket.emit('openCase', null, res => {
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
      const n = Math.random() * 100;
      return n < info.odds.bag ? 'bag' : n < info.odds.bag + info.odds.sock ? 'sock' : 'stars';
    };
    const items = Array.from({ length: 34 }, (_, i) => i === 30 ? res.won : random());
    items.forEach(kind => strip.append(pic(kind, 'cell')));
    reel.append(strip);
    modal(info.name, reel);
    xmas();
    requestAnimationFrame(() => requestAnimationFrame(() => strip.style.transform = `translateX(${-30 * 88}px)`));
    setTimeout(() => {
      if (!reel.isConnected) return; // окно уже закрыли, подарок всё равно сохранён
      const name = res.won === 'stars' ? info.refund + ' :star: возвращено' : NAMES[res.won] + ' #' + res.num;
      modal(res.won === 'stars' ? 'Подарок не выпал' : 'Ваш подарок!', pic(res.won, 'won'), richEl('h3', '', name),
        richEl('p', 'sub', 'У вас :star: ' + me.stars), button('Ещё раз', caseWindow));
      xmas();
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
        ...(mine ? [button('Открыть кейс', caseWindow)] : []));
    });
  };

  window.Gifts = { NAMES, pic, caseWindow, openStored: () => socket.emit('case', null, openStored) };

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
    entry('casesEntry', 'Кейсы', 'gift', caseWindow));
})();
