const express = require('express');
const crypto = require('crypto');

module.exports = (app, io, db, codes, save, premiumChanged) => {
  const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
  const sockets = () => [...io.sockets.sockets.values()];
  let fails = 0, since = Date.now();

  // «админ абьюз»: общие эффекты для всех, кто в мессенджере
  const abuse = () => db.abuse?.on ? db.abuse : {};
  const level = v => [1, 2, 3].includes(Number(v)) ? Number(v) : 2;
  const readAbuse = a => ({
    on: !!a?.on,
    disco: !!a?.disco,
    speed: level(a?.speed),
    glow: level(a?.glow),
    rain: ['snow', 'party', 'hearts', 'money', 'skulls', 'ghosts'].includes(a?.rain) ? a.rain : '',
    shake: !!a?.shake,
    text: String(a?.text || '').trim().slice(0, 120)
  });

  io.on('connection', socket => {
    socket.emit('abuse', abuse());
    // повторный запрос через 30 секунд создаёт новый код
    socket.use(([event, data], next) => {
      if (event === 'code') {
        const phone = String(data).trim();
        if (codes.get(phone)?.sent < Date.now() - 30000) codes.delete(phone);
      }
      next();
    });

    socket.on('resume', token => {
      if (socket.data.id) socket.data.sess = sha(token);
    });
    const fresh = () => {
      if (socket.data.id && !socket.data.sess)
        socket.data.sess = db.users[socket.data.id].tokens.at(-1);
    };
    socket.on('verify', fresh);
    socket.on('register', fresh);
  });

  app.post('/admin/api', express.json(), (req, res) => {
    const { key, action, id, sess, days, value } = req.body || {};
    const secret = process.env.ADMIN_KEY || '';
    if (secret.length < 12) return res.json({ error: 'Задайте ADMIN_KEY в Render (от 12 символов)' });
    if (Date.now() - since > 900000) { fails = 0; since = Date.now(); }
    if (fails >= 10) return res.json({ error: 'Много попыток, подождите 15 минут' });
    if (sha(key) !== sha(secret)) { fails++; return res.json({ error: 'Неверный пароль' }); }

    const user = Object.hasOwn(db.users, id) ? db.users[id] : null;

    if (action === 'session' && user) {
      user.tokens = user.tokens.filter(t => t !== sess);
      sockets().filter(s => s.data.sess === sess).forEach(s => s.conn.close());
      save();
    }

    if (action === 'abuse') {
      db.abuse = readAbuse(value);
      save();
      io.emit('abuse', abuse());
    }

    // amount > 0 начисляет звёзды, < 0 списывает
    if (action === 'stars' && user) {
      const n = Number(req.body.amount);
      if (Number.isInteger(n) && n && Math.abs(n) <= 1000000) {
        user.stars = Math.max(0, (user.stars || 0) + n);
        save();
        io.to('u:' + id).emit('stars', { stars: user.stars });
      }
    }

    // days = 0 выключает Premium, иначе включает на указанное число дней
    if (action === 'premium' && user) {
      const n = Number(days);
      if (Number.isFinite(n) && n >= 0 && n <= 3650) {
        user.premiumUntil = n ? Date.now() + n * 86400000 : 0;
        save();
        premiumChanged(id);
      }
    }

    if (action === 'account' && user) {
      for (const [cid, c] of Object.entries(db.channels)) {
        c.subs = c.subs.filter(s => s !== id);
        if (c.owner !== id) continue;
        // группа переходит другому участнику, канал удаляется вместе с владельцем
        if (c.group && c.subs.length) c.owner = c.subs.shift();
        else { delete db.channels[cid]; delete db.chats[cid]; }
      }
      delete db.users[id];
      for (const k of Object.keys(db.chats)) {
        if (k.split('|').includes(id)) delete db.chats[k];
      }
      if (db.chats.all) db.chats.all = db.chats.all.filter(m => m.from !== id);
      sockets().filter(s => s.data.id === id).forEach(s => s.conn.close());
      save();
    }

    const active = new Set(sockets().map(s => s.data.sess));
    res.json({
      abuse: db.abuse || readAbuse(),
      codes: [...codes]
        .filter(([, c]) => Date.now() - c.sent < 300000)
        .sort((a, b) => b[1].sent - a[1].sent)
        .map(([phone, c]) => ({ phone, code: c.code, sent: c.sent })),
      users: Object.entries(db.users).map(([id, u]) => ({
        id,
        name: [u.first, u.last].filter(Boolean).join(' '),
        phone: u.phone,
        username: u.username,
        stars: u.stars || 0,
        premiumUntil: u.premiumUntil > Date.now() ? u.premiumUntil : 0,
        sessions: u.tokens.map(t => ({ sess: t, active: active.has(t) }))
      }))
    });
  });
};
