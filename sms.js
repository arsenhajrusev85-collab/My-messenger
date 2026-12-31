// SMS-шлюз SMSC (smsc.ru): отправка кода, оператор и проверка номера.
// Включается переменными SMSC_LOGIN и SMSC_PASSWORD в настройках сервера.
// SMSC_HLR=1 дополнительно проверяет, существует ли номер (платный запрос).
const { SMSC_LOGIN: login, SMSC_PASSWORD: psw, SMSC_HLR, SMS_DAY_LIMIT } = process.env;
const enabled = !!(login && psw);
if (!enabled) console.log('SMSC_LOGIN и SMSC_PASSWORD не заданы: SMS не отправляются, коды видны в админ-панели');

// страна: код, сколько цифр во всём номере, с чего начинается мобильный
const RULES = [['998', 12], ['996', 12], ['992', 12], ['993', 11], ['375', 12], ['380', 12], ['994', 12],
  ['374', 11], ['995', 12], ['373', 11], ['90', 12, /^905/], ['49', [12, 13, 14]], ['7', 11, /^7[679]/], ['1', 11, /^1[2-9]/]];

function checkFormat(phone) {
  const digits = phone.slice(1);
  if (/^(\d)\1+$/.test(digits.slice(-9))) return 'Такого номера не существует';
  const rule = RULES.find(([code]) => digits.startsWith(code));
  if (!rule) return '';
  const [, length, start] = rule;
  if (![].concat(length).includes(digits.length) || (start && !start.test(digits))) return 'Проверьте номер: такого мобильного номера не бывает';
  return '';
}

async function call(script, params) {
  // пароль передаём в теле запроса, чтобы он не попал в журналы с адресом
  const res = await fetch(`https://smsc.ru/sys/${script}.php`, {
    method: 'POST',
    body: new URLSearchParams({ login, psw, fmt: '3', charset: 'utf-8', ...params }),
    signal: AbortSignal.timeout(10000)
  });
  return res.json();
}

let day = '', sent = 0;
async function sendCode(phone, code) {
  const today = new Date().toDateString();
  if (day !== today) { day = today; sent = 0; }
  // защита баланса от накрутки
  if (++sent > (Number(SMS_DAY_LIMIT) || 100)) return 'На сегодня SMS закончились, попробуйте завтра';
  try {
    const r = await call('send', { phones: phone, mes: 'Код для входа в мессенджер: ' + code });
    if (!r.error) return '';
    console.error('SMS:', r.error_code, r.error);
    return r.error_code === 7 || r.error_code === 8 ? 'На этот номер нельзя отправить SMS' : 'SMS не отправилась, попробуйте позже';
  } catch (e) {
    console.error('SMS:', e.message);
    return 'SMS не отправилась, попробуйте позже';
  }
}

// оператор по коду номера (перенос номера к другому оператору не учитывается)
async function operator(phone) {
  try {
    const r = await call('info', { get_operator: '1', phone });
    return r.error ? '' : String(r.operator || '').slice(0, 40);
  } catch { return ''; }
}

// false только если сеть точно ответила, что номера нет; при сомнении пропускаем
async function exists(phone) {
  if (SMSC_HLR !== '1') return true;
  try {
    const r = await call('send', { phones: phone, hlr: '1' });
    if (r.error) return r.error_code !== 7;
    for (let i = 0; i < 5; i++) {
      await new Promise(ok => setTimeout(ok, 2000));
      const s = await call('status', { phone, id: r.id });
      if (s.status === 1) return true;
      if ([20, 22, 25].includes(s.status)) return false;
    }
  } catch (e) {
    console.error('HLR:', e.message);
  }
  return true;
}

module.exports = { enabled, checkFormat, sendCode, operator, exists };
