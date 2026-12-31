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
  res.send(page.replace('</body>', '<script src="/chat.js"></script>\n<script src="/premium.js"></script>\n<script src="/create.js"></script>\n</body>'));
});
app.use(express.static(path.join(__dirname, 'public')));

const db = { users: {}, chats: {}, channels: {} };
const save = () => store.save(db);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const codes = new Map();

// Анонимные номера +888: без SIM и SMS, вход по секретному ключу
const isAnon = phone => /^\+888\d{8}$/.test(phone);
const byPhone = phone => Object.keys(db.users).find(i => db.users[i].phone === phone);
const keyText = v => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
const recent = new Map();
// не больше limit попыток за период
function tooOften(what, limit, period) {
  const list = (recent.get(what) || []).filter(t => t > Date.now() - period);
  recent.set(what, [...list, Date.now()]);
  return list.length >= limit;
}

// Premium действует, пока не наступил срок, заданный в админ-панели
const FRAMES = ['', 'gold', 'neon', 'fire', 'ice'];
const BADGES = ['', ':star:', '🔥', '❤️', '💯', ':crown:', ':diamond:'];
const DECOS = ['', 'garland', 'toys', 'tree', 'santa', 'all'];
const PREMIUM_EMOJI = /:(crown|diamond|star|rocket|cat|ghost|moon|bolt):/g;
const isPremium = id => (db.users[id]?.premiumUntil || 0) > Date.now();
const isChannel = id => has(db.channels, id);

const pub = id => {
  const u = db.users[id];
  const premium = isPremium(id);
  return { id, name: [u.first, u.last].filter(Boolean).join(' '), username: u.username, avatar: u.avatar,
    premium, e2e: !!u.keys?.length, frame: premium ? u.frame || '' : '', badge: premium ? u.badge || '' : '', deco: premium ? u.deco || '' : '' };
};
const own = id => ({ ...pub(id), first: db.users[id].first, last: db.users[id].last, phone: db.users[id].phone,
  premiumUntil: db.users[id].premiumUntil || 0 });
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
  if (!first) return { error: 'Введите имя' };
  const bad = checkUsername(username, myId);
  if (bad) return { error: bad };
  if (avatar && (avatar.length > 200000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(avatar)))
    return { error: 'Не удалось загрузить фото' };
  return { first, last, username, avatar };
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
    if (phone.startsWith('+888')) {
      return reply(isAnon(phone) && byPhone(phone) ? { ok: true, anon: true }
        : { error: 'Такого анонимного номера нет. Получить новый можно кнопкой ниже' });
    }
    // уже зарегистрированные номера не перепроверяем
    const bad = !byPhone(phone) && checkFormat(phone);
    if (bad) return reply({ error: bad });
    if (codes.get(phone)?.sent > Date.now() - 60000) return reply({ error: 'Подождите минуту' });
    const code = String(crypto.randomInt(10000, 100000));
    codes.set(phone, { code, sent: Date.now(), tries: 0 });
    console.log(`КОД ДЛЯ ${phone}: ${code}`);
    reply({ ok: true });
  });

  on('anon', (_, reply) => {
    if (socket.data.id) return reply({ error: 'Вы уже вошли' });
    if (socket.data.anon) return reply(socket.data.anon);
    const ip = String(socket.handshake?.headers['x-forwarded-for'] || socket.handshake?.address || '').split(',')[0];
    if (tooOften('new ' + ip, 3, 86400000)) return reply({ error: 'Слишком много номеров за сутки, попробуйте завтра' });
    let phone;
    do phone = '+888' + String(crypto.randomInt(0, 1e8)).padStart(8, '0'); while (byPhone(phone));
    // без похожих букв и цифр (0/O, 1/I)
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const key = Array.from({ length: 12 }, () => abc[crypto.randomInt(abc.length)]).join('');
    socket.data.phone = phone;
    socket.data.anon = { phone, key };
    reply(socket.data.anon);
  });

  on('verify', (d, reply) => {
    const phone = str(d?.phone, 16);
    if (isAnon(phone)) {
      const id = byPhone(phone);
      if (!id) return reply({ error: 'Такого номера нет' });
      if (tooOften('key ' + phone, 5, 900000)) return reply({ error: 'Много попыток, подождите 15 минут' });
      if (db.users[id].secret !== sha(keyText(d.code))) return reply({ error: 'Неверный ключ' });
      return reply({ token: newToken(id), ...enter(id) });
    }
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
    // от ключа храним только отпечаток
    if (socket.data.anon?.phone === phone) db.users[id].secret = sha(socket.data.anon.key);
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

  on('search', (q, reply) => {
    if (!socket.data.id) return;
    q = str(q, 40).toLowerCase().replace(/^@/, '');
    const match = u => u.username.includes(q) || u.name.toLowerCase().includes(q);
    const users = Object.keys(db.users).filter(id => id !== socket.data.id).map(pub).filter(match);
    reply([...users, ...Object.keys(db.channels).filter(c => !db.channels[c].invite).map(channelPub).filter(match)].slice(0, 20));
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
