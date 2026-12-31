// ===== Кнопка «+»: новый канал, новый чат, новый контакт =====
document.head.insertAdjacentHTML('beforeend', `<style>
  #plus { position: absolute; inset: 0; z-index: 6; }
  #plus .box { position: absolute; right: 20px; bottom: 162px; min-width: 232px; padding: 8px; display: flex; flex-direction: column; gap: 2px;
    background: #171b24; border: 1px solid #2b3244; border-radius: 22px; box-shadow: 0 12px 32px #000a; animation: plus-in .18s ease-out; transform-origin: bottom right; }
  #plus .box button { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 16px; text-align: left; font-size: 16px; }
  #plus .box button:hover { background: #212736; }
  @keyframes plus-in { from { opacity: 0; transform: scale(.7); } }
  #modal .pick { display: flex; flex-direction: column; gap: 4px; max-height: 260px; overflow-y: auto; }
  #modal .pick label { display: flex; align-items: center; gap: 12px; flex: none; padding: 8px 10px; border-radius: 16px; background: #212736; }
  #modal .pick .ava { width: 36px; height: 36px; flex: none; display: grid; place-items: center; }
  #modal .pick .ava img { width: 100%; height: 100%; object-fit: cover; }
  #modal .pick span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #modal .pick input { width: 20px; height: 20px; accent-color: #5b8cff; }
</style>`);

const closePlus = () => document.getElementById('plus')?.remove();

function plusMenu() {
  closePlus();
  const back = el('div', ''), box = el('div', 'box');
  back.id = 'plus';
  [['Создать канал', 'compose', channelWindow],
    ['Создать чат', 'chat', groupWindow],
    ['Добавить в контакты', 'person', contactWindow]
  ].forEach(([label, name, action]) => {
    const b = button(label, () => { closePlus(); action(); }, '');
    b.insertAdjacentHTML('afterbegin', icon(name, 22));
    box.append(b);
  });
  back.append(box);
  back.onclick = e => { if (e.target === back) closePlus(); };
  $('side').append(back);
}

function groupWindow() {
  // выбирать можно из контактов и тех, с кем уже есть переписка
  socket.emit('contacts', null, contacts => {
    contacts.forEach(u => people[u.id] = u);
    const ids = [...new Set([...contacts.map(u => u.id), ...Object.keys(chats)])]
      .filter(id => id !== me.id && id !== 'archive' && id !== 'all' && people[id] && !people[id].channel && !people[id].group);
    if (!ids.length) {
      return modal('Новый чат', el('p', '', 'Сначала добавьте кого-нибудь в контакты — потом его можно будет позвать в чат.'),
        button('Добавить в контакты', contactWindow));
    }
    const input = el('input', 'field');
    input.placeholder = 'Название чата';
    input.maxLength = 40;
    const list = el('div', 'pick');
    ids.forEach(id => {
      const label = el('label', ''), check = el('input', '');
      check.type = 'checkbox';
      check.value = id;
      label.append(avatarEl(id), el('span', '', title(id)), check);
      list.append(label);
    });
    const error = el('p', 'error');
    modal('Новый чат', input, el('b', '', 'Участники'), list, button('Создать', () => {
      const members = [...list.querySelectorAll('input:checked')].map(c => c.value);
      socket.emit('newGroup', { name: input.value, members }, res => {
        if (res.error) return error.textContent = res.error;
        closeModal();
        openChat(res.id);
      });
    }), error);
  });
}

function contactWindow() {
  const input = el('input', 'field');
  input.placeholder = '@юзернейм или номер телефона';
  input.maxLength = 40;
  const error = el('p', 'error');
  modal('Добавить в контакты', input, button('Добавить', () => socket.emit('addContact', input.value, res => {
    if (res.error) return error.textContent = res.error;
    people[res.user.id] = res.user;
    refreshContacts();
    modal('Контакт добавлен', el('p', '', res.user.name),
      button('Написать сообщение', () => { closeModal(); openChat(res.user.id); }));
  })), error);
}

$('fab').onclick = plusMenu;

// нажатие на название группы: выход из неё
$('pill').onclick = () => {
  const info = people[current];
  if (!info?.group) return;
  sheet([
    ['Выйти из чата', () => socket.emit('leave', info.id, () => {}), 'exit'],
    ['Отмена', () => {}]
  ]);
};

socket.on('left', id => {
  if (current === id) history.back();
  delete chats[id];
  delete people[id];
  delete unread[id];
  renderList();
});
