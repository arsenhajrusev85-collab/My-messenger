const zlib = require('zlib');
const path = require('path');

function icon(size) {
  const side = (x, y, a, b) => (x - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (y - b[1]);
  const inside = (x, y, a, b, c) => {
    const d = [side(x, y, a, b), side(x, y, b, c), side(x, y, c, a)];
    return d.every(v => v >= 0) || d.every(v => v <= 0);
  };
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const white = inside(u, v, [.2, .48], [.8, .26], [.45, .58]) || inside(u, v, [.45, .58], [.8, .26], [.66, .75]);
      raw.set(white ? [255, 255, 255] : [82, 136, 193], y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

module.exports = app => {
  for (const size of [192, 512]) {
    const png = icon(size);
    app.get(`/icon-${size}.png`, (req, res) => res.type('png').send(png));
  }
  app.get('/manifest.json', (req, res) => res.json({
    name: 'Мой мессенджер',
    short_name: 'Мессенджер',
    start_url: '/',
    display: 'standalone',
    background_color: '#0e1621',
    theme_color: '#17212b',
    icons: [192, 512].map(s => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' }))
  }));
  app.get('/.well-known/assetlinks.json', (req, res) =>
    res.sendFile(path.join(__dirname, 'assetlinks.json')));
};
