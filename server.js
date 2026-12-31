const express = require('express');
const http = require('http');
const fs = require('fs');
const store = require('./store');
const crypto = require('crypto');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// подключаем chat.js к странице мессенджера
app.get(['/', '/index.html'], (req, res) => {
  const page = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  res.send(page.replace('</body>', '<script src="/chat.js"></script>\n<script src="/premium.js"></script>\n</body>'));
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

const pub = id => {
  const u = db.users[id];
  const premium = isPremium(id);
  return { id, name: [u.first, u.last].filter(Boolean).join(' '), username: u.username, avatar: u.avatar,
    premium, frame: premium ? u.frame || '' : '', badge: premium ? u.badge || '' : '', deco: premium ? u.deco || '' : '' };
};
const own = id => ({ ...pub(id), first: db.users[id].first, last: db.users[id].last, phone: db.users[id].phone,
  premiumUntil: db.users[id].premiumUntil || 0 });
const channelPub = id => {
  const c = db.channels[id];
  return { id, name: c.name, username: '', avatar: '', channel: true, owner: c.owner, subs: c.subs.length };
};
const card = id => isChannel(id) ? channelPub(id) : pub(id);
const chatKey = (a, b) => b === 'all' ? 'all' : [a, b].sort().join('|');
const online = () => io.emit('online', [...new Set([...io.sockets.sockets.values()].map(s => s.data.id).filter(Boolean))]);

function checkUsername(name, myId) {
  if (!name) return '';
  if (!/^[a-z][a-z0-9_]{4,31}$/.test(name)) return 'От 5 символов: английские буквы, цифры, _ (первая буква)';
  if (Object.entries(db.users).some(([id, u]) => id !== myId && u.username === name)) return 'Этот юзернейм уже занят';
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
  const ownsChannel = chat => isChannel(chat) && db.channels[chat].owner === socket.data.id;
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
      if (c.owner !== id && !c.subs.includes(id)) continue;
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

  on('search', (q, reply) => {
    if (!socket.data.id) return;
    q = str(q, 40).toLowerCase().replace(/^@/, '');
    const match = u => u.username.includes(q) || u.name.toLowerCase().includes(q);
    const users = Object.keys(db.users).filter(id => id !== socket.data.id).map(pub).filter(match);
    reply([...users, ...Object.keys(db.channels).map(channelPub).filter(match)].slice(0, 20));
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

  on('newChannel', (name, reply) => {
    const id = socket.data.id;
    name = str(name, 40);
    if (!id || !isPremium(id)) return reply({ error: 'Нужен Premium' });
    if (!name) return reply({ error: 'Введите название' });
    if (Object.values(db.channels).some(c => c.owner === id)) return reply({ error: 'У вас уже есть канал' });
    const cid = '#' + crypto.randomUUID();
    db.channels[cid] = { name, owner: id, subs: [] };
    save();
    io.in('u:' + id).socketsJoin('c:' + cid);
    io.to('u:' + id).emit('channel', { channel: channelPub(cid), messages: [] });
    reply({ id: cid });
  });

  on('join', (cid, reply) => {
    const id = socket.data.id;
    cid = String(cid || '');
    if (!id || !isChannel(cid)) return reply({ error: 'Канал не найден' });
    const c = db.channels[cid];
    if (c.owner !== id && !c.subs.includes(id)) { c.subs.push(id); save(); }
    socket.join('c:' + cid);
    reply({ channel: channelPub(cid), messages: db.chats[cid] || [] });
  });

  on('send', d => {
    const me = socket.data.id;
    const to = String(d?.to || '');
    const text = str(d?.text, 4000);
    if (!me || !text) return;
    const channel = ownsChannel(to);
    if (channel ? !isPremium(me) : !validChat(to)) return;
    const k = channel ? to : chatKey(me, to);
    const msg = { id: crypto.randomUUID(), from: channel ? to : me, text, time: Date.now() };
    if (!isPremium(me)) msg.text = text.replace(PREMIUM_EMOJI, '$1');
    if (d.fwd) msg.fwd = str(d.fwd, 90);
    if (db.chats[k]?.some(m => m.id === d.reply)) msg.reply = d.reply;
    db.chats[k] = [...(db.chats[k] || []), msg].slice(-200);
    save();
    if (channel) return io.to('c:' + to).emit('msg', { chat: to, msg, users: [channelPub(to)] });
    io.to('u:' + me).emit('msg', { chat: to, msg, users: [pub(to)] });
    io.to('u:' + to).emit('msg', { chat: me, msg, users: [pub(me)] });
  });

  on('delete', d => {
    const me = socket.data.id;
    const chat = String(d?.chat || '');
    const channel = ownsChannel(chat);
    if (!me || !(channel || validChat(chat))) return;
    const k = channel ? chat : chatKey(me, chat);
    const msg = db.chats[k]?.find(m => m.id === d.id);
    if (!msg || msg.from !== (channel ? chat : me)) return;
    db.chats[k] = db.chats[k].filter(m => m !== msg);
    save();
    if (channel) return io.to('c:' + chat).emit('deleted', { chat, id: msg.id });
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
  console.error('Нет связи с базой данных:', e.message);
  process.exit(1);
});
