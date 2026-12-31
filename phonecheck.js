// Проверка формата мобильного номера по коду страны
// страна: код, сколько цифр во всём номере, с чего начинается мобильный
const RULES = [['998', 12], ['996', 12], ['992', 12], ['993', 11], ['375', 12], ['380', 12], ['994', 12],
  ['888', 11], ['881', 11], ['882', 11], ['883', 11], ['374', 11], ['995', 12], ['373', 11], ['90', 12, /^905/], ['49', [12, 13, 14]], ['7', 11, /^7[679]/], ['1', 11, /^1[2-9]/]];

function checkFormat(phone) {
  const digits = phone.slice(1);
  if (!/^88[1238]/.test(digits) && /^(\d)\1+$/.test(digits.slice(-9))) return 'Такого номера не существует';
  const rule = RULES.find(([code]) => digits.startsWith(code));
  if (!rule) return '';
  const [, length, start] = rule;
  if (![].concat(length).includes(digits.length) || (start && !start.test(digits))) return 'Проверьте номер: такого мобильного номера не бывает';
  return '';
}

module.exports = checkFormat;
