const path = require('path');

module.exports = app => {
  app.get('/manifest.json', (req, res) => res.json({
    name: 'GMessenger',
    short_name: 'GMessenger',
    start_url: '/',
    display: 'standalone',
    background_color: '#0e1621',
    theme_color: '#17212b',
    // значки лежат в public/, фон у них прозрачный
    icons: [192, 512].map(s => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' }))
  }));
  app.get('/.well-known/assetlinks.json', (req, res) =>
    res.sendFile(path.join(__dirname, 'assetlinks.json')));
};
