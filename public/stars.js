// ===== Stars: внутренняя валюта мессенджера =====
// Пополняет баланс администратор, пользователи могут дарить звёзды друг другу.
(() => {
  const balance = () => me?.stars || 0;

  function wallet() {
    modal('Мои звёзды', richEl('h2', '', ':star: ' + balance()),
      el('p', 'sub', 'Чтобы купить звёзды, напишите в Телеграм владельцу @reichsleiters. Он начислит их на ваш аккаунт.'),
      button('Написать в Телеграм', () => open('https://t.me/reichsleiters', '_blank')),
      el('p', 'sub', 'Подарить звёзды: откройте личный чат и нажмите на имя вверху.'));
  }

  function giftWindow(id) {
    const input = el('input', 'field');
    input.type = 'number';
    input.min = 1;
    input.inputMode = 'numeric';
    input.placeholder = 'Сколько звёзд';
    const error = el('p', 'error');
    const send = button('Подарить', () => {
      send.disabled = true; // двойное нажатие не должно отправить дважды
      socket.emit('gift', { to: id, amount: Number(input.value) }, res => {
        send.disabled = false;
        if (res.error) return error.textContent = res.error;
        me.stars = res.stars;
        modal('Готово', richEl('p', '', 'Звёзды отправлены. Осталось: :star: ' + res.stars));
      });
    });
    modal('Подарить звёзды', richEl('p', 'sub', title(id) + ' · у вас :star: ' + balance()), input, send, error);
  }

  window.giftStars = giftWindow;

  const entry = el('button', '');
  entry.type = 'button';
  entry.id = 'starsEntry';
  entry.innerHTML = icon('star', 22);
  entry.append('Stars — мои звёзды');
  entry.onclick = wallet;
  document.querySelector('#settingsPanel button').after(entry);

  const plainPill = $('pill').onclick;
  $('pill').onclick = () => {
    const info = people[current];
    if (current === 'archive' || !info || info.group || info.channel) return plainPill?.();
    const id = current;
    sheet([['Подарить звёзды', () => giftWindow(id), 'star'], ['Подарки пользователя', () => showGifts(id), 'gift'], ['Предложить обмен', () => openTrade(id), 'swap'], ['Отмена', () => {}, 'close']]);
  };

  socket.on('stars', ({ stars, from, amount }) => {
    if (!me) return;
    me.stars = stars;
    if (from) modal('Вам подарили звёзды', richEl('h2', '', ':star: ' + amount), el('p', '', 'От: ' + from));
  });
})();
