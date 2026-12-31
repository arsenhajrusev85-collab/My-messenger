// ===== Подарки (NFT) и кейсы =====
(() => {
  const NAMES = { sock: 'Носок Деда Мороза', bag: 'Мешок с подарками' };

  // свои анимированные рисунки
  const ART = {
    sock: `<svg viewBox="0 0 100 100" class="art sock"><g class="swing">
      <path d="M50 4v10" stroke="#c9a227" stroke-width="3" fill="none"/>
      <path d="M34 22h30v36c0 6-3 10-8 14L42 84c-9 8-24 3-24-9 0-6 4-9 9-13l7-6z" fill="#e5484d"/>
      <path d="M18 75c0-6 4-9 9-13 9 2 16 11 15 22-9 8-24 3-24-9z" fill="#fff"/>
      <rect x="29" y="13" width="40" height="15" rx="7" fill="#fff"/>
      <path class="twinkle" d="M49 36l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd54a"/></g>
      <g fill="#fff"><circle class="twinkle" cx="12" cy="30" r="3"/><circle class="twinkle late" cx="86" cy="52" r="4"/><circle class="twinkle later" cx="76" cy="14" r="2.5"/></g></svg>`,
    bag: `<svg viewBox="0 0 100 100" class="art bag">
      <g class="hop"><rect x="28" y="16" width="20" height="20" rx="3" fill="#2fbf71"/><path d="M36 16h4v20h-4z" fill="#ffd54a"/></g>
      <g class="hop late"><rect x="52" y="12" width="18" height="22" rx="3" fill="#4c8dff"/><path d="M59 12h4v22h-4z" fill="#fff"/></g>
      <g class="breathe"><path d="M34 34h32c18 14 26 28 24 42-2 14-18 18-40 18s-38-4-40-18c-2-14 6-28 24-42z" fill="#c0392b"/>
      <path d="M30 34q20 8 40 0" stroke="#ffd54a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path class="twinkle" d="M50 52l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd54a"/></g>
      <g fill="#ffe9a8"><circle class="twinkle" cx="10" cy="40" r="3.5"/><circle class="twinkle late" cx="90" cy="38" r="3"/><circle class="twinkle later" cx="84" cy="14" r="4"/><circle class="twinkle late" cx="14" cy="14" r="2.5"/></g></svg>`,
    stars: `<svg viewBox="0 0 100 100" class="art"><path class="twinkle" d="M50 10l12 26 28 3-21 19 6 28-25-15-25 15 6-28-21-19 28-3z" fill="#ffd54a"/></svg>`
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .art { width: 100%; height: 100%; display: block; }
    .art g, .art path, .art circle { transform-box: fill-box; }
    .art .swing { transform-origin: 50% 0; animation: swing 2.4s ease-in-out infinite; }
    .art .hop { animation: hop 1.6s ease-in-out infinite; }
    .art .breathe { transform-origin: 50% 100%; animation: breathe 1.6s ease-in-out infinite; }
    .art .twinkle { transform-origin: center; animation: twinkle 1.8s ease-in-out infinite; }
    .art .late { animation-delay: -.6s; } .art .later { animation-delay: -1.2s; }
    @keyframes swing { 0%, 100% { transform: rotate(-9deg); } 50% { transform: rotate(9deg); } }
    @keyframes hop { 0%, 100% { transform: translateY(2px); } 50% { transform: translateY(-9px); } }
    @keyframes breathe { 50% { transform: scale(1.04, .97); } }
    @keyframes twinkle { 50% { opacity: .25; transform: scale(.6); } }
    #modal .card.xmas { background: radial-gradient(circle at 50% 0, #1f6b45, #0f2d22 45%, #2a0f16); border-color: #c9a227; }
    .xmas h3 { color: #ffe9a8; font-size: 20px; }
    .garland-line { display: flex; justify-content: space-between; border-top: 2px solid #2fbf71; }
    .garland-line i { width: 10px; height: 14px; border-radius: 50%; background: #ff5c5c; animation: blink 1.4s ease-in-out infinite; }
    .garland-line i:nth-child(3n+2) { background: #ffd54a; animation-delay: -.5s; }
    .garland-line i:nth-child(3n) { background: #4c8dff; animation-delay: -1s; }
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
  </style>`);

  const pic = (kind, cls) => {
    const box = el('div', cls);
    box.innerHTML = ART[kind];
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
      const open = button('', () => {
        open.disabled = true;
        socket.emit('openCase', null, res => {
          if (res.error) { open.disabled = false; return error.textContent = res.error; }
          spin(res, info);
        });
      });
      open.append(...rich('Открыть за ' + info.price + ' :star:'));
      modal(info.name, drops, richEl('p', 'sub', 'У вас :star: ' + (me.stars || 0)), open, error);
      xmas();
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
