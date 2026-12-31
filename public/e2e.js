// ===== Сквозное шифрование личных чатов =====
// У каждого устройства своя пара ключей. Закрытый ключ не покидает телефон (IndexedDB),
// сервер получает только открытый и хранит сообщения зашифрованными.
(() => {
  const realIo = window.io;
  const curve = { name: 'ECDH', namedCurve: 'P-256' };
  const LOCKED = ':lock: Это сообщение нельзя прочитать на этом устройстве';
  const b64 = data => btoa(String.fromCharCode(...new Uint8Array(data)));
  const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
  let mine = null; // { pair, pub }

  const db = () => new Promise((ok, fail) => {
    const open = indexedDB.open('keys', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('keys');
    open.onsuccess = () => ok(open.result);
    open.onerror = () => fail(open.error);
  });
  const request = async (mode, run) => {
    const base = await db();
    return new Promise((ok, fail) => {
      const r = run(base.transaction('keys', mode).objectStore('keys'));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
    });
  };

  async function loadKey(id) {
    mine = null;
    try {
      let pair = await request('readonly', s => s.get(id));
      if (!pair) {
        pair = await crypto.subtle.generateKey(curve, false, ['deriveKey']);
        await request('readwrite', s => s.put(pair, id));
      }
      mine = { pair, pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)) };
    } catch (e) {
      console.warn('Шифрование недоступно на этом устройстве', e);
    }
  }

  // общий ключ двух устройств
  async function shared(pub) {
    const theirs = await crypto.subtle.importKey('raw', bytes(pub), curve, false, []);
    return crypto.subtle.deriveKey({ name: 'ECDH', public: theirs }, mine.pair.privateKey,
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const lock = async (key, data) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return { iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)) };
  };
  const unlock = (key, iv, data) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, key, bytes(data));

  // сообщение шифруется один раз, а его ключ — отдельно для каждого устройства обоих собеседников
  async function seal(content, devices) {
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
    const body = await lock(key, new TextEncoder().encode(JSON.stringify(content)));
    const keys = {};
    for (const pub of new Set([...devices, mine.pub])) {
      const k = await lock(await shared(pub), raw);
      keys[pub] = { iv: k.iv, k: k.data };
    }
    return { from: mine.pub, ...body, keys };
  }

  async function open(m) {
    if (!m?.e2e) return;
    try {
      const entry = m.e2e.keys[mine.pub];
      const raw = await unlock(await shared(m.e2e.from), entry.iv, entry.k);
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      const content = JSON.parse(new TextDecoder().decode(await unlock(key, m.e2e.iv, m.e2e.data)));
      m.text = String(content.text);
      if (content.fwd) m.fwd = String(content.fwd);
    } catch {
      m.text = LOCKED;
    }
  }

  window.io = (...args) => {
    const socket = realIo(...args);
    const on = socket.on.bind(socket), emit = socket.emit.bind(socket);
    // очереди сохраняют порядок сообщений, пока идёт расшифровка и шифрование
    let incoming = Promise.resolve(), outgoing = Promise.resolve();
    const queue = job => incoming = incoming.then(job).catch(e => console.error(e));

    socket.on = (event, fn) => {
      if (!['msg', 'deleted', 'read', 'user', 'channel'].includes(event)) return on(event, fn);
      return on(event, data => queue(async () => {
        if (event === 'msg') await open(data.msg);
        fn(data);
      }));
    };

    async function send(data) {
      const to = String(data.to);
      if (to.startsWith('#') || !mine) return emit('send', data);
      const devices = await new Promise(ok => emit('keys', to, ok));
      // собеседник ещё не заходил с новой версией: шифровать нечем
      if (!devices.theirs.length) return emit('send', data);
      let text = data.text;
      if (!me.premium) text = text.replace(/:(crown|diamond|star|rocket|cat|ghost|moon|bolt):/g, '$1');
      const e2e = await seal({ text: text.slice(0, 4000), fwd: data.fwd }, [...devices.theirs, ...devices.mine]);
      emit('send', { to, e2e, reply: data.reply });
    }

    socket.emit = (event, data, reply) => {
      if (event === 'send') {
        outgoing = outgoing.then(() => send(data)).catch(e => {
          console.error(e);
          alert('Не удалось отправить сообщение');
        });
        return socket;
      }
      if (!['resume', 'verify', 'register'].includes(event)) return emit(event, data, reply);
      return emit(event, data, res => queue(async () => {
        if (res.me) {
          await loadKey(res.me.id);
          if (mine) emit('setKey', mine.pub);
          for (const list of Object.values(res.chats || {})) for (const m of list) await open(m);
          if (mine && res.people[res.me.id]) res.people[res.me.id].e2e = true;
        }
        reply(res);
      }));
    };
    socket.encrypted = () => !!mine;
    return socket;
  };
})();
