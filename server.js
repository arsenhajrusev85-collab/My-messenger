const express = require('express');
const http = require('http');
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));

const db = { users: {}, chats: {} };
try { Object.assign(db, JSON.parse(fs.readFileSync('data.json'))); } catch {}
const save = () => fs.writeFile('data.json', JSON.stringify(db), () => {});
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const key = (a, b) => b === 'all' ? 'all' : [a, b].sort().join('|');
const online = () => io.emit('online', [...new Set([...io.sockets.sockets.values()].map(s => s.data.id).filter(Boolean))]);

io.on('connection', socket => {
  socket.on('auth', (d, reply) => {
    if (typeof reply !== 'function' || socket.data.id) return;
    const name = String(d?.name || '').trim();
    const pass = String(d?.pass || '');
    const id = name.toLowerCase();
    if (!/^[a-zа-яё0-9_]{3,20}$/.test(id) || ['all', 'archive', '__proto__', 'constructor'].includes(id))
      return reply({ error: 'Имя: 3–20 букв, цифр или _' });
    if (pass.length < 6 || pass.length > 100) return reply({ error: 'Пароль: минимум 6 символов' });

    let user = has(db.users, id) ? db.users[id] : null;
    const salt = user ? user.salt : crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(pass, salt, 32).toString('hex');
    if (user && user.hash !== hash) return reply({ error: 'Неверный пароль или имя занято' });
    if (!user) { db.users[id] = { name, salt, hash }; save(); }

    socket.data.id = id;
    socket.join(['all', 'u:' + id]);

    const chats = { all: db.chats.all || [] };
    const names = { [id]: db.users[id].name };
    for (const [k, list] of Object.entries(db.chats)) {
      const pair = k.split('|');
      if (pair.length < 2 || !pair.includes(id)) continue;
      const peer = pair[0] === id ? pair[1] : pair[0];
      chats[peer] = list;
      names[peer] = db.users[peer].name;
    }
    reply({ id, chats, names });
    online();
  });

  socket.on('search', (q, reply) => {
    if (!socket.data.id || typeof reply !== 'function') return;
    q = String(q).toLowerCase().trim();
    reply(Object.entries(db.users)
      .filter(([id]) => id !== socket.data.id && id.includes(q))
      .slice(0, 20)
      .map(([id, u]) => ({ id, name: u.name })));
  });

  socket.on('send', d => {
    const me = socket.data.id;
    const to = String(d?.to || '');
    const text = String(d?.text || '').trim().slice(0, 4000);
    if (!me || !text || to === me || (to !== 'all' && !has(db.users, to))) return;

    const msg = { from: me, name: db.users[me].name, text, time: Date.now() };
    if (d.fwd) msg.fwd = String(d.fwd).slice(0, 20);
    const k = key(me, to);
    db.chats[k] = [...(db.chats[k] || []), msg].slice(-200);
    save();

    if (to === 'all') io.to('all').emit('msg', { chat: 'all', msg });
    else {
      io.to('u:' + me).emit('msg', { chat: to, msg, peer: db.users[to].name });
      io.to('u:' + to).emit('msg', { chat: me, msg, peer: msg.name });
    }
  });

  socket.on('disconnect', online);
});

server.listen(process.env.PORT || 3000);
