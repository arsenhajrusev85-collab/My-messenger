const express = require('express');
const http = require('http');
const fs = require('fs');
const store = require('./store');
const checkFormat = require('./phonecheck');
const crypto = require('crypto');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// подключаем chat.js к странице мессенджера
app.get(['/', '/index.html'], (req, res) => {
  const page = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  res.send(page.replace('</body>', '<script src="/chat.js"></script>\n<script src="/premium.js"></script>\n<script src="/create.js"></script>\n<script src="/abuse.js"></script>\n<script src="/stars.js"></script>\n<script src="/gifts.js"></script>\n<script src="/trade.js"></script>\n<script src="/profile.js"></script>\n<script src="/select.js"></script>\n</body>'));
});
app.use(express.static(path.join(__dirname, 'public')));

const db = { users: {}, chats: {}, channels: {} };
const save = () => store.save(db);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const codes = new Map();

// Premium действует, пока не наступил срок, заданный в админ-панели
const FRAMES = ['', 'gold', 'neon', 'fire', 'ice'];
const BADGES = ['', ':star:', '🔥', '❤️', '💯', ':crown:', ':diamond:'];
const DECOS = ['', 'garland', 'toys', 'tree', 'santa', 'all'];
const PREMIUM_EMOJI = /:(crown|diamond|star|rocket|cat|ghost|moon|bolt):/g;
const isPremium = id => (db.users[id]?.premiumUntil || 0) > Date.now();
const isChannel = id => has(db.channels, id);

const CASES = {
  xmas: { name: '2027 Christmas Case', price: 5000, refund: 1000, drops: { bag: 1, sock: 5000 } },
  animal: { name: 'Animal Case', price: 750, refund: 150, drops: { bear: 5000, dog: 2500, unicorn: 100 } }
};
// сколько каких ящиков у человека; раньше тут было просто число новогодних
const counts = c => typeof c === 'number' ? { xmas: c } : c || {};
const held = id => counts(db.users[id].cases);

const pub = id => {
  const u = db.users[id];
  const premium = isPremium(id);
  return { id, name: [u.first, u.last].filter(Boolean).join(' '), username: u.username, avatar: u.avatar, about: u.about || '',
    premium, e2e: !!u.keys?.length, frame: premium ? u.frame || '' : '', badge: premium ? u.badge || '' : '', deco: premium ? u.deco || '' : '' };
};
const own = id => ({ ...pub(id), first: db.users[id].first, last: db.users[id].last, phone: db.users[id].phone,
  stars: db.users[id].stars || 0, premiumUntil: db.users[id].premiumUntil || 0 });
// зашифрованное сообщение сервер прочитать не может, проверяет только форму и размер
function readSealed(e) {
  const ok = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
  const list = e?.keys && typeof e.keys === 'object' ? Object.entries(e.keys) : [];
  if (!ok(e?.from, 100) || !ok(e.iv, 24) || !ok(e.data, 40000) || !list.length || list.length > 10) return null;
  if (!list.every(([pub, k]) => ok(pub, 100) && ok(k?.iv, 24) && ok(k.k, 100))) return null;
  return { from: e.from, iv: e.iv, data: e.data, keys: Object.fromEntries(list.map(([pub, k]) => [pub, { iv: k.iv, k: k.k }])) };
}
const channelPub = id => {
  const c = db.channels[id];
  const group = !!c.group;
  // в группе создатель тоже участник, у канала считаем только подписчиков
  // invite есть только у частных; такие карточки получают лишь участники
  return { id, name: c.name, username: c.username || '', invite: c.invite || '', avatar: '', channel: !group, group,
    owner: c.owner, subs: c.subs.length + (group ? 1 : 0) };
};
const isGroup = id => isChannel(id) && !!db.channels[id].group;
const isMember = (c, id) => c.owner === id || c.subs.includes(id);
const members = c => [c.owner, ...c.subs].filter(i => has(db.users, i)).map(pub);
const card = id => isChannel(id) ? channelPub(id) : pub(id);
const chatKey = (a, b) => b === 'all' ? 'all' : [a, b].sort().join('|');
const online = () => io.emit('online', [...new Set([...io.sockets.sockets.values()].map(s => s.data.id).filter(Boolean))]);

function checkUsername(name, myId) {
  if (!name) return '';
  if (!/^[a-z][a-z0-9_]{4,31}$/.test(name)) return 'От 5 символов: английские буквы, цифры, _ (первая буква)';
  // юзернеймы людей, чатов и каналов не должны совпадать
  if (Object.entries(db.users).some(([id, u]) => id !== myId && u.username === name) ||
    Object.values(db.channels).some(c => c.username === name)) return 'Этот юзернейм уже занят';
  return '';
}

function readProfile(d, myId) {
  const first = str(d?.first, 40), last = str(d?.last, 40);
  const username = str(d?.username, 32).toLowerCase();
  const avatar = String(d?.avatar || '');
  const about = str(d?.about, 70);
  if (!first) return { error: 'Введите имя' };
  const bad = checkUsername(username, myId);
  if (bad) return { error: bad };
  if (avatar && (avatar.length > 200000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(avatar)))
    return { error: 'Не удалось загрузить фото' };
  return { first, last, username, avatar, about };
}

io.on('connection', socket => {
  const on = (event, fn) => socket.on(event, (data, reply) => fn(data, typeof reply === 'function' ? reply : () => {}));

  // кому принадлежит чат и кого уведомлять
  const validChat = chat => chat !== socket.data.id && has(db.users, chat);
  const ownsChannel = chat => isChannel(chat) && !isGroup(chat) && db.channels[chat].owner === socket.data.id;
  const inGroup = chat => isGroup(chat) && isMember(db.channels[chat], socket.data.id);
  const notify = (event, chat, extra) => {
    const me = socket.data.id;
    io.to('u:' + me).emit(event, { chat, ...extra });
    io.to('u:' + chat).emit(event, { chat: me, ...extra });
  };

  function enter(id) {
    socket.data.id = id;
    socket.join(['all', 'u:' + id]);
    const chats = {};
    const ids = new Set([id]);
    for (const [k, list] of Object.entries(db.chats)) {
      const pair = k.split('|');
      if (pair.length < 2 || !pair.includes(id)) continue;
      const peer = pair[0] === id ? pair[1] : pair[0];
      chats[peer] = list;
      ids.add(peer);
    }
    const people = {};
    ids.forEach(i => { if (has(db.users, i)) people[i] = pub(i); });
    for (const [cid, c] of Object.entries(db.channels)) {
      if (!isMember(c, id)) continue;
      if (c.group) members(c).forEach(u => people[u.id] = u);
      socket.join('c:' + cid);
      chats[cid] = db.chats[cid] || [];
      people[cid] = channelPub(cid);
    }
    online();
    return { me: own(id), chats, people };
  }

  function newToken(id) {
    const token = crypto.randomBytes(32).toString('hex');
    db.users[id].tokens = [...db.users[id].tokens, sha(token)].slice(-5);
    save();
    return token;
  }

  on('code', (phone, reply) => {
    phone = str(phone, 16);
    if (!/^\+\d{10,15}$/.test(phone)) return reply({ error: 'Введите номер с кодом страны, например +7…' });
    // уже зарегистрированные номера не перепроверяем
    const bad = !Object.values(db.users).some(u => u.phone === phone) && checkFormat(phone);
    if (bad) return reply({ error: bad });
    if (codes.get(phone)?.sent > Date.now() - 60000) return reply({ error: 'Подождите минуту' });
    const code = String(crypto.randomInt(10000, 100000));
    codes.set(phone, { code, sent: Date.now(), tries: 0 });
    console.log(`КОД ДЛЯ ${phone}: ${code}`);
    reply({ ok: true });
  });

  on('verify', (d, reply) => {
    const phone = str(d?.phone, 16);
    const c = codes.get(phone);
    if (!c || c.sent < Date.now() - 300000 || ++c.tries > 5) return reply({ error: 'Код устарел, запросите новый' });
    if (c.code !== str(d?.code, 5)) return reply({ error: 'Неверный код' });
    codes.delete(phone);
    const id = Object.keys(db.users).find(i => db.users[i].phone === phone);
    if (!id) { socket.data.phone = phone; return reply({ isNew: true }); }
    reply({ token: newToken(id), ...enter(id) });
  });

  on('register', (d, reply) => {
    const phone = socket.data.phone;
    if (!phone || socket.data.id || Object.values(db.users).some(u => u.phone === phone))
      return reply({ error: 'Подтвердите номер заново (обновите страницу)' });
    const p = readProfile(d);
    if (p.error) return reply(p);
    const id = crypto.randomUUID();
    db.users[id] = { ...p, phone, tokens: [] };
    reply({ token: newToken(id), ...enter(id) });
    socket.to('all').emit('user', pub(id));
  });

  on('resume', (token, reply) => {
    const h = sha(token);
    const id = Object.keys(db.users).find(i => db.users[i].tokens.includes(h));
    reply(id ? enter(id) : { error: true });
  });

  on('check', (name, reply) => reply(checkUsername(str(name, 32).toLowerCase(), socket.data.id)));

  on('profile', (d, reply) => {
    const id = socket.data.id;
    if (!id) return reply({ error: 'Войдите заново' });
    const p = readProfile(d, id);
    if (p.error) return reply(p);
    Object.assign(db.users[id], p);
    save();
    io.to('all').emit('user', pub(id));
    reply({ me: own(id) });
  });

  on('logout', (token, reply) => {
    const id = socket.data.id;
    if (id) {
      db.users[id].tokens = db.users[id].tokens.filter(t => t !== sha(token));
      save();
    }
    reply();
  });

  // открытые ключи устройств для сквозного шифрования, не больше 5 на человека
  on('setKey', key => {
    const id = socket.data.id;
    if (!id || typeof key !== 'string' || !/^[A-Za-z0-9+/]{87}=$/.test(key)) return;
    const keys = db.users[id].keys || [];
    if (keys.includes(key)) return;
    db.users[id].keys = [...keys, key].slice(-5);
    save();
    io.to('all').emit('user', pub(id));
  });

  on('keys', (other, reply) => {
    const id = socket.data.id;
    other = String(other || '');
    if (!id) return;
    reply({ theirs: (has(db.users, other) && db.users[other].keys) || [], mine: db.users[id].keys || [] });
  });

  // кейсы: выпадение решает только сервер. Шансы из 10000, остаток возвращается звёздами
  const caseKind = k => has(CASES, String(k)) ? String(k) : 'xmas';

  on('case', (kind, reply) => {
    kind = caseKind(kind);
    const box = CASES[kind];
    const odds = Object.fromEntries(Object.entries(box.drops).map(([k, n]) => [k, n / 100]));
    const rest = 10000 - Object.values(box.drops).reduce((a, n) => a + n, 0);
    if (rest) odds.stars = rest / 100;
    const uid = socket.data.id;
    reply({ id: kind, name: box.name, price: box.price, refund: box.refund, odds, have: uid ? held(uid)[kind] || 0 : 0 });
  });

  on('cases', (_, reply) => reply(Object.entries(CASES).map(([id, c]) =>
    ({ id, name: c.name, price: c.price, have: socket.data.id ? held(socket.data.id)[id] || 0 : 0 }))));

  // купленный ящик лежит в инвентаре, пока его не откроют или не обменяют
  on('buyCase', (kind, reply) => {
    const id = socket.data.id;
    if (!id) return reply({ error: 'Войдите заново' });
    kind = caseKind(kind);
    const me = db.users[id];
    if ((me.stars || 0) < CASES[kind].price) return reply({ error: 'Не хватает звёзд' });
    me.stars -= CASES[kind].price;
    me.cases = { ...held(id), [kind]: (held(id)[kind] || 0) + 1 };
    save();
    io.to('u:' + id).emit('stars', { stars: me.stars });
    reply({ stars: me.stars, cases: me.cases[kind] });
  });

  on('openCase', (kind, reply) => {
    const id = socket.data.id;
    if (!id) return reply({ error: 'Войдите заново' });
    kind = caseKind(kind);
    const me = db.users[id], box = CASES[kind];
    if (!held(id)[kind]) return reply({ error: 'В инвентаре нет таких ящиков' });
    me.cases = { ...held(id), [kind]: held(id)[kind] - 1 };
    let roll = crypto.randomInt(10000), won = 'stars';
    for (const [k, n] of Object.entries(box.drops)) {
      if (roll < n) { won = k; break; }
      roll -= n;
    }
    let num = 0;
    if (won === 'stars') me.stars = (me.stars || 0) + box.refund;
    else {
      // у каждого подарка свой порядковый номер
      db.minted ||= {};
      num = db.minted[won] = (db.minted[won] || 0) + 1;
      (me.gifts ||= []).push({ kind: won, num, time: Date.now() });
    }
    save();
    io.to('u:' + id).emit('stars', { stars: me.stars || 0 });
    reply({ won, num, stars: me.stars || 0, cases: me.cases[kind] });
  });

  // ===== Обмен подарками и ящиками, только между людьми с Premium =====
  const giftKey = g => g.kind + ':' + g.num;
  const stock = uid => ({ gifts: [...(db.users[uid].gifts || [])].reverse(), cases: held(uid) });
  // разбирает одну сторону обмена; null, если у хозяина этого нет
  function side(d, uid) {
    const list = Array.isArray(d?.gifts) ? d.gifts : [];
    const want = Object.entries(counts(d?.cases)).filter(([, n]) => n !== 0);
    if (list.length > 50 || !want.every(([k, n]) => has(CASES, k) && Number.isInteger(n) && n > 0 && n <= (held(uid)[k] || 0))) return null;
    const gifts = [...new Set(list.map(String))];
    const owned = new Set((db.users[uid].gifts || []).map(giftKey));
    return gifts.every(k => owned.has(k)) ? { gifts, cases: Object.fromEntries(want) } : null;
  }
  const size = part => part.gifts.length + Object.keys(part.cases).length;
  const trades = () => (db.trades ||= {});
  const tradeView = t => ({ id: t.id, from: pub(t.from), to: pub(t.to), give: t.give, take: t.take });
  const ping = (uid, data) => io.to('u:' + uid).emit('trade', data);

  // кому предлагаем: по юзернейму или id, с тем, что у него есть
  on('tradePeer', (q, reply) => {
    const id = socket.data.id;
    if (!id) return reply({ error: 'Войдите заново' });
    if (!isPremium(id)) return reply({ error: 'Обмен доступен только с Premium' });
    q = str(q, 100);
    const name = q.toLowerCase().replace(/^@/, '');
    const other = has(db.users, q) ? q : name && Object.keys(db.users).find(i => db.users[i].username === name);
    if (!other) return reply({ error: 'Пользователь не найден' });
    if (other === id) return reply({ error: 'Это вы' });
    if (!isPremium(other)) return reply({ error: 'У этого пользователя нет Premium' });
    reply({ user: pub(other), theirs: stock(other), mine: stock(id) });
  });

  on('tradeOffer', (d, reply) => {
    const id = socket.data.id;
    const to = String(d?.to || '');
    if (!id) return reply({ error: 'Войдите заново' });
    if (!isPremium(id)) return reply({ error: 'Обмен доступен только с Premium' });
    if (to === id || !has(db.users, to)) return reply({ error: 'Пользователь не найден' });
    if (!isPremium(to)) return reply({ error: 'У этого пользователя нет Premium' });
    if (Object.values(trades()).filter(t => t.from === id).length >= 10)
      return reply({ error: 'Слишком много предложений, отмените старые' });
    const give = side(d.give, id), take = side(d.take, to);
    if (!give || !take) return reply({ error: 'Этих предметов уже нет, откройте обмен заново' });
    if (!size(give) && !size(take)) return reply({ error: 'Выберите, что менять' });
    const trade = { id: crypto.randomUUID(), from: id, to, give, take, time: Date.now() };
    trades()[trade.id] = trade;
    save();
    ping(to, { type: 'offer', name: pub(id).name });
    reply({ ok: true });
  });

  on('trades', (_, reply) => {
    const id = socket.data.id;
    if (!id) return reply({ incoming: [], outgoing: [] });
    const list = Object.values(trades()).reverse();
    reply({ incoming: list.filter(t => t.to === id).map(tradeView), outgoing: list.filter(t => t.from === id).map(tradeView) });
  });

  on('tradeAccept', (tid, reply) => {
    const id = socket.data.id;
    const t = has(trades(), String(tid)) && trades()[tid];
    // принять может только тот, кому предложили
    if (!id || !t || t.to !== id) return reply({ error: 'Предложение уже не действует' });
    if (!isPremium(t.from) || !isPremium(t.to)) return reply({ error: 'У обоих должен быть Premium' });
    // пока предложение ждало, предметы могли открыть или обменять
    if (!side(t.give, t.from) || !side(t.take, t.to)) {
      delete trades()[t.id];
      save();
      return reply({ error: 'Предметы уже недоступны, предложение отменено' });
    }
    const move = (a, b, what) => {
      const from = db.users[a], into = db.users[b];
      const moved = (from.gifts || []).filter(g => what.gifts.includes(giftKey(g)));
      from.gifts = (from.gifts || []).filter(g => !moved.includes(g));
      into.gifts = [...(into.gifts || []), ...moved];
      for (const [k, n] of Object.entries(counts(what.cases))) {
        from.cases = { ...held(a), [k]: held(a)[k] - n };
        into.cases = { ...held(b), [k]: (held(b)[k] || 0) + n };
      }
    };
    move(t.from, t.to, t.give);
    move(t.to, t.from, t.take);
    delete trades()[t.id];
    save();
    ping(t.from, { type: 'accepted', name: pub(id).name });
    reply({ ok: true });
  });

  // отклонить чужое предложение или отменить своё
  on('tradeCancel', (tid, reply) => {
    const id = socket.data.id;
    const t = has(trades(), String(tid)) && trades()[tid];
    if (!id || !t || (t.from !== id && t.to !== id)) return reply({ error: 'Предложение уже не действует' });
    delete trades()[t.id];
    save();
    ping(t.from === id ? t.to : t.from, { type: 'cancelled' });
    reply({ ok: true });
  });

  // страница профиля: человек с подарками или чат с участниками
  on('view', (target, reply) => {
    const id = socket.data.id;
    target = String(target || '');
    if (!id) return reply({ error: 'Войдите заново' });
    if (has(db.users, target)) return reply({ user: pub(target), gifts: [...(db.users[target].gifts || [])].reverse() });
    if (!isChannel(target)) return reply({ error: 'Профиль не найден' });
    const c = db.channels[target], inside = isMember(c, id);
    // частные чаты и каналы видят только участники
    if (!inside && (c.invite || (c.group && !c.username))) return reply({ error: 'Это частный чат' });
    reply({ channel: channelPub(target), members: c.group && inside ? members(c) : [] });
  });

  on('gifts', (other, reply) => {
    other = String(other || '');
    if (!socket.data.id || !has(db.users, other)) return reply([]);
    reply([...(db.users[other].gifts || [])].reverse());
  });

  // подарок звёзд другому пользователю
  on('gift', (d, reply) => {
    const id = socket.data.id;
    const to = String(d?.to || ''), amount = Number(d?.amount);
    if (!id) return reply({ error: 'Войдите заново' });
    if (to === id || !has(db.users, to)) return reply({ error: 'Получатель не найден' });
    if (!Number.isInteger(amount) || amount < 1) return reply({ error: 'Введите целое число от 1' });
    const me = db.users[id], other = db.users[to];
    if ((me.stars || 0) < amount) return reply({ error: 'Не хватает звёзд' });
    me.stars -= amount;
    other.stars = (other.stars || 0) + amount;
    save();
    io.to('u:' + id).emit('stars', { stars: me.stars });
    io.to('u:' + to).emit('stars', { stars: other.stars, from: pub(id).name, amount });
    reply({ stars: me.stars });
  });

  on('search', (q, reply) => {
    if (!socket.data.id) return;
    q = str(q, 40).toLowerCase();
    const at = q.startsWith('@'); // с @ ищем только по юзернейму
    q = q.replace(/^@/, '');
    const match = u => at ? !!u.username && u.username.includes(q)
      : (u.username || '').includes(q) || u.name.toLowerCase().includes(q);
    const all = [...Object.keys(db.users).filter(id => id !== socket.data.id).map(pub),
      ...Object.keys(db.channels).filter(c => !db.channels[c].invite).map(channelPub)].filter(match);
    // сначала те, у кого юзернейм начинается с набранного
    all.sort((a, b) => (b.username || '').startsWith(q) - (a.username || '').startsWith(q));
    reply(all.slice(0, at ? 100 : 20));
  });

  // кто стоит за @юзернеймом из сообщения
  on('resolve', (name, reply) => {
    if (!socket.data.id) return;
    name = str(name, 40).toLowerCase().replace(/^@/, '');
    const user = name && Object.keys(db.users).find(i => db.users[i].username === name);
    if (user) return reply({ user: pub(user) });
    const chat = name && Object.keys(db.channels).find(i => db.channels[i].username === name);
    reply(chat ? { channel: channelPub(chat) } : { error: 'Такого юзернейма нет' });
  });

  on('decorate', (d, reply) => {
    const id = socket.data.id;
    if (!id || !isPremium(id)) return reply({ error: 'Нужен Premium' });
    const deco = d?.deco || '';
    if (!FRAMES.includes(d?.frame) || !BADGES.includes(d?.badge) || !DECOS.includes(deco)) return reply({ error: 'Нет такого украшения' });
    Object.assign(db.users[id], { frame: d.frame, badge: d.badge, deco });
    save();
    io.to('all').emit('user', pub(id));
    reply({ me: own(id) });
  });

  // каналы и групповые чаты может создавать каждый, не больше 20 на человека
  const tooMany = () => Object.values(db.channels).filter(c => c.owner === socket.data.id).length >= 20;

  function create(cid, data) {
    db.channels[cid] = data;
    save();
    const rooms = [data.owner, ...data.subs].map(i => 'u:' + i);
    io.in(rooms).socketsJoin('c:' + cid);
    io.to(rooms).emit('channel', { channel: channelPub(cid), messages: [], members: data.group ? members(data) : [] });
  }

  // публичный — с юзернеймом, частный — вход только по ссылке
  function access(d) {
    if (d?.type === 'private') return { invite: crypto.randomBytes(12).toString('base64url') };
    const username = str(d?.username, 32).toLowerCase();
    if (!username) return { error: 'Придумайте юзернейм' };
    const error = checkUsername(username);
    return error ? { error } : { username };
  }

  on('checkName', (name, reply) => reply(checkUsername(str(name, 32).toLowerCase())));

  on('newChannel', (d, reply) => {
    const id = socket.data.id;
    const name = str(d?.name, 40);
    if (!id) return reply({ error: 'Войдите заново' });
    if (!name) return reply({ error: 'Введите название' });
    if (tooMany()) return reply({ error: 'Слишком много каналов и чатов' });
    const type = access(d);
    if (type.error) return reply(type);
    const cid = '#' + crypto.randomUUID();
    create(cid, { name, owner: id, subs: [], ...type });
    reply({ id: cid });
  });

  on('newGroup', (d, reply) => {
    const id = socket.data.id;
    const name = str(d?.name, 40);
    if (!id) return reply({ error: 'Войдите заново' });
    if (!name) return reply({ error: 'Введите название' });
    const list = Array.isArray(d?.members) ? d.members.slice(0, 100) : [];
    const subs = [...new Set(list)].filter(i => typeof i === 'string' && i !== id && has(db.users, i));
    if (tooMany()) return reply({ error: 'Слишком много каналов и чатов' });
    const type = access(d);
    if (type.error) return reply(type);
    const cid = '#' + crypto.randomUUID();
    create(cid, { name, owner: id, subs, group: true, ...type });
    reply({ id: cid });
  });

  on('leave', (cid, reply) => {
    const id = socket.data.id;
    cid = String(cid || '');
    if (!id || !inGroup(cid)) return reply({ error: 'Чат не найден' });
    const c = db.channels[cid];
    c.subs = c.subs.filter(s => s !== id);
    // если ушёл создатель, чат переходит следующему участнику
    if (c.owner === id) c.owner = c.subs.shift();
    io.in('u:' + id).socketsLeave('c:' + cid);
    if (c.owner) io.to('c:' + cid).emit('channel', { channel: channelPub(cid), messages: db.chats[cid] || [], members: members(c) });
    else { delete db.channels[cid]; delete db.chats[cid]; }
    save();
    io.to('u:' + id).emit('left', cid);
    reply({ ok: true });
  });

  function addMember(cid) {
    const id = socket.data.id;
    const c = db.channels[cid];
    socket.join('c:' + cid);
    const data = () => ({ channel: channelPub(cid), messages: db.chats[cid] || [], members: c.group ? members(c) : [] });
    if (isMember(c, id)) return data();
    c.subs.push(id);
    save();
    // остальные участники чата видят новичка
    if (c.group) io.to('c:' + cid).emit('channel', data());
    return data();
  }

  on('join', (cid, reply) => {
    const id = socket.data.id;
    cid = String(cid || '');
    if (!id || !isChannel(cid)) return reply({ error: 'Канал не найден' });
    const c = db.channels[cid];
    // в частный чат или канал по id не войти, нужна ссылка
    if (!isMember(c, id) && (c.invite || (c.group && !c.username))) return reply({ error: 'Нужна ссылка-приглашение' });
    reply(addMember(cid));
  });

  on('joinLink', (code, reply) => {
    if (!socket.data.id) return reply({ error: 'Войдите заново' });
    code = String(code || '');
    const cid = code && Object.keys(db.channels).find(i => db.channels[i].invite === code);
    if (!cid) return reply({ error: 'Ссылка недействительна' });
    reply(addMember(cid));
  });

  // контакты: добавляем по юзернейму или номеру телефона
  on('contacts', (_, reply) => {
    const id = socket.data.id;
    if (!id) return;
    reply((db.users[id].contacts || []).filter(i => has(db.users, i)).map(pub));
  });

  let tries = 0, since = Date.now();
  on('addContact', (q, reply) => {
    const id = socket.data.id;
    if (!id) return reply({ error: 'Войдите заново' });
    // ограничение, чтобы нельзя было перебирать чужие номера
    if (Date.now() - since > 3600000) { tries = 0; since = Date.now(); }
    if (++tries > 30) return reply({ error: 'Слишком много попыток, попробуйте позже' });
    q = str(q, 40).toLowerCase();
    let digits = /^\+?[\d\s()-]{10,}$/.test(q) ? q.replace(/\D/g, '') : '';
    if (digits.length === 11 && digits[0] === '8') digits = '7' + digits.slice(1);
    const name = q.replace(/^@/, '');
    const found = name && Object.keys(db.users).find(i => digits ? db.users[i].phone === '+' + digits : db.users[i].username === name);
    if (!found) return reply({ error: 'Пользователь не найден' });
    if (found === id) return reply({ error: 'Это вы' });
    const list = db.users[id].contacts || [];
    if (!list.includes(found)) { db.users[id].contacts = [...list, found]; save(); }
    reply({ user: pub(found) });
  });

  on('send', d => {
    const me = socket.data.id;
    const to = String(d?.to || '');
    const text = str(d?.text, 4000);
    if (!me || (!text && !d?.e2e)) return;
    const channel = ownsChannel(to), group = inGroup(to);
    if (!channel && !group && !validChat(to)) return;
    const k = channel || group ? to : chatKey(me, to);
    const msg = { id: crypto.randomUUID(), from: channel ? to : me, text, time: Date.now() };
    if (!isPremium(me)) msg.text = text.replace(PREMIUM_EMOJI, '$1');
    if (d.fwd) msg.fwd = str(d.fwd, 90);
    // сквозное шифрование бывает только в личных чатах
    if (d.e2e) {
      const sealed = !channel && !group && readSealed(d.e2e);
      if (!sealed) return;
      delete msg.text;
      delete msg.fwd;
      msg.e2e = sealed;
    }
    if (db.chats[k]?.some(m => m.id === d.reply)) msg.reply = d.reply;
    db.chats[k] = [...(db.chats[k] || []), msg].slice(-200);
    save();
    if (channel) return io.to('c:' + to).emit('msg', { chat: to, msg, users: [channelPub(to)] });
    if (group) return io.to('c:' + to).emit('msg', { chat: to, msg, users: [channelPub(to), pub(me)] });
    io.to('u:' + me).emit('msg', { chat: to, msg, users: [pub(to)] });
    io.to('u:' + to).emit('msg', { chat: me, msg, users: [pub(me)] });
  });

  on('delete', d => {
    const me = socket.data.id;
    const chat = String(d?.chat || '');
    const channel = ownsChannel(chat), group = inGroup(chat);
    if (!me || !(channel || group || validChat(chat))) return;
    const k = channel || group ? chat : chatKey(me, chat);
    const msg = db.chats[k]?.find(m => m.id === d.id);
    if (!msg || msg.from !== (channel ? chat : me)) return;
    db.chats[k] = db.chats[k].filter(m => m !== msg);
    save();
    if (channel || group) return io.to('c:' + chat).emit('deleted', { chat, id: msg.id });
    notify('deleted', chat, { id: msg.id });
  });

  on('read', chat => {
    const me = socket.data.id;
    chat = String(chat || '');
    if (!me || !validChat(chat)) return;
    const fresh = (db.chats[chatKey(me, chat)] || []).filter(m => m.from !== me && !m.read);
    if (!fresh.length) return;
    fresh.forEach(m => m.read = true);
    save();
    notify('read', chat, { reader: me });
  });

  socket.on('disconnect', online);
});

// Сообщаем всем, что Premium пользователя изменился
const premiumChanged = id => {
  io.to('all').emit('user', pub(id));
  io.to('u:' + id).emit('premium', own(id));
};

// Отключаем закончившийся Premium
setInterval(() => {
  const expired = Object.keys(db.users).filter(id => db.users[id].premiumUntil && !isPremium(id));
  if (!expired.length) return;
  expired.forEach(id => db.users[id].premiumUntil = 0);
  save();
  expired.forEach(premiumChanged);
}, 5000);

require('./admin')(app, io, db, codes, save, premiumChanged);
require('./pwa')(app);

// сначала читаем базу, потом принимаем пользователей
store.load().then(saved => {
  Object.assign(db, saved);
  Object.values(db.chats).flat().forEach(m => { m.id ||= crypto.randomUUID(); });
  server.listen(process.env.PORT || 3000);
}).catch(e => {
  console.error('Не удалось открыть базу данных:', e.message);
  process.exit(1);
});
