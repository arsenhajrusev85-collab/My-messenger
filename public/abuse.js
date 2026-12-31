// ===== Админ абьюз: эффекты, которые администратор включает сразу всем =====
(() => {
  const DROPS = { snow: ':snow:', party: '🎉', hearts: '❤️', money: ':money:', skulls: ':skull:', ghosts: ':ghost:' };
  let state = {}, muted = false;

  document.head.insertAdjacentHTML('beforeend', `<style>
    #abuse { position: fixed; inset: 0; z-index: 9000; pointer-events: none; overflow: hidden; }
    #abuse .disco { position: absolute; inset: 0; animation: disco linear infinite; }
    @keyframes disco { 0%, 100% { background: #ff2d75; } 20% { background: #ffb300; } 40% { background: #22d36b; } 60% { background: #1fa2ff; } 80% { background: #a44bff; } }
    #abuse .drop { position: absolute; top: -40px; line-height: 0; animation: drop linear infinite; }
    @keyframes drop { to { transform: translateY(110vh) rotate(360deg); } }
    #abuse .notice { position: absolute; top: 90px; left: 16px; right: 16px; padding: 14px; border-radius: 20px; text-align: center; font-weight: 700;
      background: #171b24e6; border: 2px solid #ffb300; color: #fff; overflow-wrap: anywhere; }
    #abuse .mute { position: absolute; left: 12px; bottom: 96px; pointer-events: auto; padding: 8px 14px; border-radius: 16px; background: #000b; color: #fff; font-size: 13px; }
    body.shake #list, body.shake #messages { animation: shake .5s ease-in-out infinite; }
    @keyframes shake { 25% { transform: translate(3px, -2px) rotate(.4deg); } 75% { transform: translate(-3px, 2px) rotate(-.4deg); } }
  </style>`);

  const node = (tag, cls, text = '') => {
    const e = document.createElement(tag);
    e.className = cls;
    e.textContent = text;
    return e;
  };

  function draw() {
    document.getElementById('abuse')?.remove();
    document.body.classList.toggle('shake', !!state.on && !!state.shake && !muted);
    if (!state.on) return;
    const layer = node('div', '');
    layer.id = 'abuse';
    if (!muted) {
      if (state.disco) {
        const disco = node('div', 'disco');
        // цвета плавно переливаются, без резких вспышек
        disco.style.opacity = [0.12, 0.2, 0.3][state.glow - 1];
        disco.style.animationDuration = [10, 6, 4][state.speed - 1] + 's';
        layer.append(disco);
      }
      if (DROPS[state.rain]) {
        for (let i = 0; i < 28; i++) {
          const drop = node('span', 'drop');
          drop.innerHTML = emoji(DROPS[state.rain], 28);
          drop.style.left = Math.random() * 100 + '%';
          drop.style.animationDuration = 3 + Math.random() * 4 + 's';
          drop.style.animationDelay = -Math.random() * 6 + 's';
          layer.append(drop);
        }
      }
      if (state.text) layer.append(richEl('div', 'notice', state.text));
    }
    // каждый может выключить эффекты у себя
    const mute = node('button', 'mute', muted ? 'Включить эффекты' : 'Выключить эффекты');
    mute.type = 'button';
    mute.onpointerdown = e => e.preventDefault();
    mute.onclick = () => { muted = !muted; draw(); };
    layer.append(mute);
    document.body.append(layer);
  }

  socket.on('abuse', next => {
    state = next || {};
    if (!state.on) muted = false;
    draw();
  });
})();
