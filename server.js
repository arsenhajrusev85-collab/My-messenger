const express = require('express');
const http = require('http');
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// подключаем chat.js к странице мессенджера
app.get(['/', '/index.html'], (req, res) => {
  const page = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  res.send(page.replace('</body>', '<script src="/chat.js"></script>\n</body>'));
});
app.use(express.static(path.join(__dirname, 'public')));

const db = { users: {}, chats: {} };
try { Object.assign(db, JSON.parse(fs.readFileSync('data.json'))); } catch {}
Object.values(db.chats).flat().forEach(m => { m.id ||= crypto.randomUUID(); });
const save = () => fs.writeFileSync('data.json', JSON.stringify(db));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const codes = new Map();

const pub = id => {
  const u = db.users[id];
  return { id, name: [u.first, u.last].filter(Boolean).join(' '), username: u.username, avatar: u.avatar };
};
const own = id => ({ ...pub(id), first: db.users[id].first, last: db.users[id].last, phone: db.users[id].phone });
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
  const validChat = chat => chat === 'all' || (chat !== socket.data.id && has(db.users, chat));
  const notify = (event, chat, extra) => {
    const me = socket.data.id;
    if (chat === 'all') return io.to('all').emit(event, { chat, ...extra });
    io.to('u:' + me).emit(event, { chat, ...extra });
    io.to('u:' + chat).emit(event, { chat: me, ...extra });
  };

  function enter(id) {
    socket.data.id = id;
    socket.join(['all', 'u:' + id]);
    const chats = { all: db.chats.all || [] };
    const ids = new Set([id, ...chats.all.map(m => m.from)]);
    for (const [k, list] of Object.entries(db.chats)) {
      const pair = k.split('|');
      if (pair.length < 2 || !pair.includes(id)) continue;
      const peer = pair[0] === id ? pair[1] : pair[0];
      chats[peer] = list;
      ids.add(peer);
    }
    const people = {};
    ids.forEach(i => { if (has(db.users, i)) people[i] = pub(i); });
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
    reply(Object.keys(db.users).filter(id => id !== socket.data.id).map(pub)
      .filter(u => u.username.includes(q) || u.name.toLowerCase().includes(q)).slice(0, 20));
  });

  on('send', d => {
    const me = socket.data.id;
    const to = String(d?.to || '');
    const text = str(d?.text, 4000);
    if (!me || !text || !validChat(to)) return;
    const k = chatKey(me, to);
    const msg = { id: crypto.randomUUID(), from: me, text, time: Date.now() };
    if (d.fwd) msg.fwd = str(d.fwd, 90);
    if (db.chats[k]?.some(m => m.id === d.reply)) msg.reply = d.reply;
    db.chats[k] = [...(db.chats[k] || []), msg].slice(-200);
    save();
    if (to === 'all') io.to('all').emit('msg', { chat: 'all', msg, users: [pub(me)] });
    else {
      io.to('u:' + me).emit('msg', { chat: to, msg, users: [pub(to)] });
      io.to('u:' + to).emit('msg', { chat: me, msg, users: [pub(me)] });
    }
  });

  on('delete', d => {
    const me = socket.data.id;
    const chat = String(d?.chat || '');
    if (!me || !validChat(chat)) return;
    const k = chatKey(me, chat);
    const msg = db.chats[k]?.find(m => m.id === d.id);
    if (!msg || msg.from !== me) return;
    db.chats[k] = db.chats[k].filter(m => m !== msg);
    save();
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

require('./admin')(app, io, db, codes, save);
require('./pwa')(app);

server.listen(process.env.PORT || 3000);
