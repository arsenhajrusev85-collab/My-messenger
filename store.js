// Хранилище: Postgres, если задана DATABASE_URL, иначе файл data.json (для запуска на компьютере)
const fs = require('fs');

const url = process.env.DATABASE_URL;

if (!url) {
  console.log('DATABASE_URL не задана: данные пишутся в data.json и на Render пропадут после обновления');
  module.exports = {
    async load() {
      try { return JSON.parse(fs.readFileSync('data.json')); } catch { return {}; }
    },
    save: db => fs.writeFileSync('data.json', JSON.stringify(db))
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
          [JSON.stringify(data)]);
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
      return res.rows[0]?.data || {};
    },
    save(db) {
      data = db;
      dirty = true;
      writing ||= Promise.resolve().then(flush);
    }
  };
}
