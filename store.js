// Хранилище: Postgres, если задана DATABASE_URL, иначе файл data.json (для запуска на компьютере)
const fs = require('fs');
const crypto = require('crypto');

// Шифрование базы (AES-256-GCM). Ключ лежит только в настройках сервера, не в коде и не в базе.
// Если ключ потерять, зашифрованные данные прочитать будет нельзя.
const secret = process.env.ENCRYPT_KEY || '';
const key = secret.length >= 16 ? crypto.createHash('sha256').update(secret).digest() : null;
if (!key) console.log('ENCRYPT_KEY не задан (или короче 16 символов): база не шифруется');

function seal(db) {
  const json = JSON.stringify(db);
  if (!key) return json;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  return JSON.stringify({ sealed: Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64') });
}

// старые незашифрованные данные читаются как есть
function unseal(saved) {
  if (!saved.sealed) return saved;
  if (!key) throw new Error('база зашифрована, а ENCRYPT_KEY не задан');
  const raw = Buffer.from(saved.sealed, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  try {
    return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8'));
  } catch {
    throw new Error('ENCRYPT_KEY не подходит к этой базе, верните прежний ключ');
  }
}

const url = process.env.DATABASE_URL;

if (!url) {
  console.log('DATABASE_URL не задана: данные пишутся в data.json и на Render пропадут после обновления');
  module.exports = {
    async load() {
      let saved;
      try { saved = JSON.parse(fs.readFileSync('data.json')); } catch { return {}; }
      return unseal(saved);
    },
    save: db => fs.writeFileSync('data.json', seal(db))
  };
} else {
  const { Pool } = require('pg');
  // Supabase: шифруем соединение; его сертификат не входит в стандартный список, поэтому не проверяем
  const ssl = /supabase/.test(url) ? { rejectUnauthorized: false } : undefined;
  const pool = new Pool({ connectionString: url, ssl });
  pool.on('error', e => console.error('База данных:', e.message));
  let data, dirty = false, writing = null;

  // пишем по очереди, чтобы старая копия не перезаписала новую
  async function flush() {
    while (dirty) {
      dirty = false;
      try {
        await pool.query('INSERT INTO store (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = $1',
          [seal(data)]);
      } catch (e) {
        dirty = true;
        console.error('Не удалось сохранить:', e.message);
        await new Promise(r => setTimeout(r, 3000));
      }
    }
    writing = null;
  }

  // перед остановкой сервера дописываем несохранённое
  process.on('SIGTERM', async () => {
    await writing;
    process.exit(0);
  });

  module.exports = {
    // если база недоступна, сервер не запустится и не затрёт данные пустыми
    async load() {
      await pool.query('CREATE TABLE IF NOT EXISTS store (id int PRIMARY KEY, data jsonb NOT NULL)');
      const res = await pool.query('SELECT data FROM store WHERE id = 1');
      const saved = res.rows[0]?.data;
      if (!saved) return {};
      const db = unseal(saved);
      // ключ только что добавили: сразу перезаписываем старые данные зашифрованными
      if (key && !saved.sealed) this.save(db);
      return db;
    },
    save(db) {
      data = db;
      dirty = true;
      writing ||= Promise.resolve().then(flush);
    }
  };
}
