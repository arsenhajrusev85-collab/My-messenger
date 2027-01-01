// ===== Инвентарь и обмен =====
(() => {
  const { NAMES, CRATES, pic, casesMenu } = Gifts;
  const owned = cases => Object.entries(cases).filter(([, n]) => n > 0);

  document.head.insertAdjacentHTML('beforeend', `<style>
    .drop-card.crate { border-color: #2fb06a; }
    .drop-card.zoo { border-color: #33e0d0; }
    button.drop-card { color: inherit; font: inherit; font-size: 12px; cursor: pointer; }
    .drop-card.sel { border-color: #5b8cff; background: #5b8cff33; box-shadow: 0 0 0 2px #5b8cff; }
    .trade-title { color: #8fb0ff; font-weight: 700; }
    .stepper { display: flex; flex: none; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 18px; background: #212736; }
    .stepper .pic { width: 44px; height: 44px; flex: none; }
    .stepper span { flex: 1; font-size: 13px; }
    .stepper button { width: 38px; height: 38px; border-radius: 12px; background: #2f3750; font-size: 20px; }
    .stepper b { min-width: 22px; text-align: center; }
    .offer { display: flex; flex: none; flex-direction: column; gap: 8px; padding: 12px; border-radius: 20px; background: #212736; }
    .offer .items { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .offer .mini { width: 44px; height: 56px; display: flex; flex-direction: column; align-items: center; font-size: 11px; }
    .offer .mini > div { width: 40px; height: 40px; }
    .offer .two { display: flex; gap: 8px; }
    .offer .two button { flex: 1; padding: 10px; border-radius: 14px; text-align: center; }
    .offer .no { background: #2f3750; }
  </style>`);

  const card = (kind, label, mark, tag = 'div') => {
    const box = el(tag, 'drop-card ' + kind);
    box.append(pic(kind, 'pic'), el('span', '', label), el('b', '', mark));
    return box;
  };

  // ---------- инвентарь ----------
  function inventory() {
    socket.emit('cases', null, list => socket.emit('gifts', me.id, gifts => {
      const grid = el('div', 'drops'), crates = list.filter(c => c.have);
      crates.forEach(c => grid.append(card(CRATES[c.id].art, CRATES[c.id].name, '×' + c.have)));
      gifts.forEach(g => grid.append(card(g.kind, NAMES[g.kind], '#' + g.num)));
      modal('Инвентарь',
        crates.length || gifts.length ? grid : el('p', 'sub', 'Здесь пока пусто'),
        ...crates.map(c => button('Открыть ' + CRATES[c.id].name, () => Gifts.openStored(c.id))),
        button('Купить ящик', casesMenu, 'choice keep'),
        button('Обмен', () => openTrade(), 'choice keep'));
    }));
  }

  // ---------- обмен ----------
  const needPremium = () => modal('Обмен',
    el('p', 'sub', 'Обмен подарками и ящиками доступен только с Premium. Он нужен обоим участникам.'),
    button('Открыть Premium', openPremium));

  // что лежит в одной стороне сделки
  function items(part) {
    const row = el('div', 'items');
    const mini = (kind, mark) => {
      const box = el('div', 'mini');
      box.append(pic(kind, ''), el('b', '', mark));
      row.append(box);
    };
    part.gifts.forEach(key => { const [kind, num] = key.split(':'); mini(kind, '#' + num); });
    owned(part.cases).forEach(([kind, n]) => mini(CRATES[kind].art, '×' + n));
    if (!row.children.length) row.append(el('span', 'sub', 'ничего'));
    return row;
  }

  const act = (event, data, done) => socket.emit(event, data, res => {
    if (res.error) return modal('Не получилось', el('p', 'sub', res.error), button('К обмену', tradeWindow));
    done(res);
  });

  function offer(t, incoming) {
    const box = el('div', 'offer');
    const who = incoming ? t.from : t.to;
    const buttons = el('div', 'two');
    if (incoming) buttons.append(
      button('Принять', () => act('tradeAccept', t.id, () =>
        modal('Обмен состоялся', el('p', 'sub', 'Предметы уже в инвентаре'), button('Открыть инвентарь', inventory)))),
      button('Отклонить', () => act('tradeCancel', t.id, tradeWindow), 'no'));
    else buttons.append(button('Отменить', () => act('tradeCancel', t.id, tradeWindow), 'no'));
    box.append(el('b', '', (incoming ? 'От: ' : 'Кому: ') + who.name),
      el('span', 'sub', incoming ? 'Вы получите' : 'Вы отдадите'), items(t.give),
      el('span', 'sub', incoming ? 'Вы отдадите' : 'Вы получите'), items(t.take), buttons);
    return box;
  }

  function tradeWindow() {
    if (!me.premium) return needPremium();
    socket.emit('trades', null, ({ incoming, outgoing }) => {
      const input = el('input', 'field');
      input.placeholder = '@юзернейм друга';
      input.autocapitalize = 'off';
      const error = el('p', 'error');
      const next = button('Новый обмен', () => {
        if (!input.value.trim()) return error.textContent = 'Введите юзернейм';
        compose(input.value.trim(), message => error.textContent = message);
      });
      modal('Обмен', input, next, error,
        ...(incoming.length ? [el('div', 'trade-title', 'Вам предлагают'), ...incoming.map(t => offer(t, true))] : []),
        ...(outgoing.length ? [el('div', 'trade-title', 'Ваши предложения'), ...outgoing.map(t => offer(t, false))] : []));
    });
  }

  function compose(who, fail) {
    socket.emit('tradePeer', who, res => {
      if (res.error) return fail(res.error);
      const give = { gifts: new Set(), cases: {} }, take = { gifts: new Set(), cases: {} };

      // выбор предметов: подарки нажатием, ящики кнопками − и +
      function picker(stock, chosen) {
        const nodes = [];
        owned(stock.cases).forEach(([kind, have]) => {
          const box = el('div', 'stepper'), count = el('b', '', '0');
          const step = (label, delta) => button(label, () => {
            chosen.cases[kind] = Math.min(have, Math.max(0, (chosen.cases[kind] || 0) + delta));
            count.textContent = chosen.cases[kind];
          }, '');
          box.append(pic(CRATES[kind].art, 'pic'), el('span', '', `${CRATES[kind].name}, есть ${have}`), step('−', -1), count, step('+', 1));
          nodes.push(box);
        });
        const grid = el('div', 'drops');
        stock.gifts.forEach(g => {
          const key = g.kind + ':' + g.num;
          const item = card(g.kind, NAMES[g.kind], '#' + g.num, 'button');
          item.type = 'button';
          item.onclick = () => {
            item.classList.toggle('sel') ? chosen.gifts.add(key) : chosen.gifts.delete(key);
          };
          grid.append(item);
        });
        if (stock.gifts.length) nodes.push(grid);
        if (!nodes.length) nodes.push(el('p', 'sub', 'Нечего предложить'));
        return nodes;
      }

      const error = el('p', 'error');
      const send = button('Отправить предложение', () => {
        send.disabled = true;
        const pack = p => ({ gifts: [...p.gifts], cases: p.cases });
        socket.emit('tradeOffer', { to: res.user.id, give: pack(give), take: pack(take) }, answer => {
          send.disabled = false;
          if (answer.error) return error.textContent = answer.error;
          modal('Предложение отправлено', el('p', 'sub', res.user.name + ' увидит его в разделе «Обмен»'), button('К обмену', tradeWindow));
        });
      });
      modal('Обмен: ' + res.user.name,
        el('div', 'trade-title', 'Вы отдаёте'), ...picker(res.mine, give),
        el('div', 'trade-title', 'Вы получаете'), ...picker(res.theirs, take),
        send, error);
    });
  }

  window.openTrade = id => {
    if (!id) return tradeWindow();
    if (!me.premium) return needPremium();
    compose(id, message => modal('Обмен', el('p', 'sub', message)));
  };

  socket.on('trade', ({ type, name }) => {
    if (type === 'offer') modal('Предложение обмена', el('p', 'sub', name + ' предлагает вам обмен'), button('Посмотреть', tradeWindow));
    if (type === 'accepted') modal('Обмен состоялся', el('p', 'sub', name + ' принял ваше предложение'), button('Открыть инвентарь', inventory));
  });

  const entry = (id, label, name, action) => {
    const b = el('button', '');
    b.type = 'button';
    b.id = id;
    b.innerHTML = icon(name, 22);
    b.append(label);
    b.onclick = action;
    return b;
  };
  document.getElementById('casesEntry').after(
    entry('inventoryEntry', 'Инвентарь', 'box', inventory),
    entry('tradeEntry', 'Обмен — Premium', 'swap', () => tradeWindow()));
})();
