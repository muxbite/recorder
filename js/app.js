/* Muxbite Recorder · UI wiring */
(() => {
  const $ = MB.$, qs = s => document.querySelector(s);
  const el = {
    video:$('preview'), empty:$('empty'), hud:$('hud'), clock:$('clock'), size:$('size'), count:$('count'),
    start:$('btnStart'), pause:$('btnPause'), pauseLbl:$('pauseLbl'), stop:$('btnStop'), dl:$('btnDownload'), clr:$('btnDiscard'),
    msg:$('msg'), stage:$('stage'), fs:$('fs'), win:$('winState'), chips:$('tplChips'), grid:$('tplGrid'), none:$('noMatch'),
    sys:$('optSystem'), mic:$('optMic'), q:$('optQuality'), fps:$('optFps'), cd:$('optCount'),
    support:$('support'), theme:$('themeBtn'), search:$('searchInput')
  };
  const opts = [el.sys, el.mic, el.q, el.fps, el.cd];
  let timer = null, busy = false, active = null;
  const say = (t, c) => { el.msg.textContent = t || ''; el.msg.className = 'msg' + (c ? ' ' + c : ''); };
  const icon = id => `<svg class="i"><use href="#i-${id}"/></svg>`;

  /* templates */
  const specs = t => [MB.qualityLabel(t.bitrate), t.system && t.mic ? 'System + mic' : t.system ? 'System audio' : t.mic ? 'Mic only' : 'No audio'];
  const rec = new MB.Recorder({
    onData: n => { el.size.textContent = MB.formatMB(n); },
    onState: s => { if (s === 'idle') clearInterval(timer); render(); },
    onFinish: ({ url, blob, duration }) => {
      el.video.srcObject = null; el.video.src = url; el.video.muted = false; el.video.controls = true;
      say(`Ready: ${MB.formatTime(duration)} · ${MB.formatMB(blob.size)}. Download before you close this tab.`, 'ok'); render();
    }
  });

  function applyTemplate(id) {
    const t = MB.TEMPLATES.find(x => x.id === id); if (!t) return;
    el.fps.value = t.fps; el.q.value = t.bitrate; el.sys.checked = t.system; el.mic.checked = t.mic; el.cd.value = t.count;
    active = id; renderChips(); say(`Template “${t.name}” applied. Press Start recording.`, 'ok');
  }
  function renderChips() {
    el.chips.innerHTML = '';
    MB.TEMPLATES.forEach(t => {
      const b = document.createElement('button');
      b.className = 'chip' + (t.id === active ? ' on' : ''); b.textContent = t.name;
      b.disabled = rec.state !== 'idle' || busy; b.onclick = () => applyTemplate(t.id); el.chips.appendChild(b);
    });
  }
  MB.TEMPLATES.forEach(t => {
    const b = document.createElement('button');
    b.className = 'tcard c-' + t.c; b.dataset.q = (t.name + ' ' + t.desc).toLowerCase();
    b.innerHTML = `<span class="thumb">${icon(t.icon)}<em>${t.fps} FPS</em></span>` +
      `<span class="tinfo"><b>${t.name}</b><small>${specs(t).join(' · ')}</small><small class="d">${t.desc}</small></span>`;
    b.onclick = () => { applyTemplate(t.id); $('recorder').scrollIntoView({ behavior: 'smooth' }); };
    el.grid.appendChild(b);
  });
  el.search.oninput = () => {
    const q = el.search.value.trim().toLowerCase(); let n = 0;
    el.grid.querySelectorAll('.tcard').forEach(c => { const ok = !q || c.dataset.q.includes(q); c.style.display = ok ? '' : 'none'; if (ok) n++; });
    el.none.hidden = n > 0; if (q) $('templates').scrollIntoView({ behavior: 'smooth' });
  };

  /* state -> UI */
  function render() {
    const idle = rec.state === 'idle', paused = rec.state === 'pause';
    el.start.disabled = !idle || busy || !MB.supported();
    el.pause.disabled = idle; el.stop.disabled = idle; el.pauseLbl.textContent = paused ? 'Resume' : 'Pause';
    el.dl.disabled = !(rec.blob && idle); el.clr.disabled = !(rec.blob && idle);
    opts.forEach(o => o.disabled = !idle || busy);
    el.hud.classList.toggle('on', !idle); el.hud.classList.toggle('paused', paused);
    const st = rec.state === 'rec' ? ['Recording', 'rec'] : paused ? ['Paused', 'pause'] : busy ? ['Get ready', 'pause'] : rec.blob ? ['Saved in memory', 'done'] : ['Ready', ''];
    el.win.textContent = st[0]; el.win.className = 'status ' + st[1];
    document.title = rec.state === 'rec' ? '● Recording · Muxbite' : paused ? 'Paused · Muxbite' : 'Muxbite Recorder · Free browser screen recorder';
    renderChips();
  }
  function countdown(n) {
    return new Promise(res => {
      if (!n) return res();
      let i = n; el.count.textContent = i; el.count.classList.add('on');
      const iv = setInterval(() => { i--; if (i <= 0) { clearInterval(iv); el.count.classList.remove('on'); res(); } else el.count.textContent = i; }, 1000);
    });
  }
  async function start() {
    say('');
    if (!MB.supported()) { say('This browser can’t record screens.', 'err'); return; }
    busy = true; render();
    try {
      const r = await rec.start({
        fps: +el.fps.value, system: el.sys.checked, mic: el.mic.checked, bitrate: +el.q.value,
        beforeStart: async stream => {
          el.video.srcObject = stream; el.video.muted = true; el.video.controls = false; el.video.play().catch(() => {});
          el.empty.style.display = 'none'; $('recorder').scrollIntoView({ behavior: 'smooth' });
          await countdown(+el.cd.value);
        }
      });
      busy = false; el.clock.textContent = '00:00'; el.size.textContent = '';
      clearInterval(timer); timer = setInterval(() => { el.clock.textContent = MB.formatTime(rec.elapsed()); }, 250);
      if (r.micDenied) say('Microphone blocked. Recording without it.', 'err');
      else if (r.noSystemAudio) say('No system audio shared. Tick “Share audio” in the picker (best with a Chrome tab).', 'err');
      render();
    } catch (e) {
      busy = false; rec.cancel(); el.count.classList.remove('on'); el.video.srcObject = null; if (!rec.blob) el.empty.style.display = '';
      say(e && e.name === 'NotAllowedError' ? 'Screen share was cancelled. Press Start recording and choose a source.' : 'Could not start: ' + (e && e.message), 'err');
      render();
    }
  }
  function discard() {
    rec.discard(); el.video.removeAttribute('src'); el.video.load(); el.video.controls = false;
    el.empty.style.display = ''; el.clock.textContent = '00:00'; el.size.textContent = ''; say(''); render();
  }
  function fullscreen() {
    const d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else { const f = el.stage.requestFullscreen || el.stage.webkitRequestFullscreen; if (f) { const p = f.call(el.stage); if (p && p.catch) p.catch(() => {}); } }
  }

  /* theme (white by default) */
  function setTheme(dark, save) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    qs('meta[name=theme-color]').content = dark ? '#0f0f0f' : '#ffffff';
    el.theme.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
    if (save) try { localStorage.setItem('mb-theme', dark ? 'dark' : 'light'); } catch (e) {}
  }
  setTheme(document.documentElement.dataset.theme === 'dark', false);
  el.theme.onclick = () => setTheme(document.documentElement.dataset.theme !== 'dark', true);

  /* sidebar */
  $('menuBtn').onclick = () => innerWidth >= 900 ? document.body.classList.toggle('mini') : document.body.classList.toggle('open');
  $('scrim').onclick = () => document.body.classList.remove('open');
  $('sidebar').addEventListener('click', e => { if (e.target.closest('a')) document.body.classList.remove('open'); });
  const links = document.querySelectorAll('[data-s]');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.dataset.s === e.target.id));
  }), { rootMargin: '-35% 0px -55% 0px' });
  ['recorder', 'templates', 'features', 'how', 'faq'].forEach(id => io.observe($(id)));

  el.start.onclick = start; el.pause.onclick = () => rec.togglePause(); el.stop.onclick = () => rec.stop();
  el.dl.onclick = () => rec.save(); el.clr.onclick = discard; el.fs.onclick = fullscreen;
  addEventListener('keydown', e => {
    if (!e.altKey) return; const k = e.key.toLowerCase();
    if (k === 'r') { e.preventDefault(); if (rec.state === 'idle') { if (!busy) start(); } else rec.stop(); }
    if (k === 'p') { e.preventDefault(); rec.togglePause(); }
  });
  addEventListener('beforeunload', e => { if (rec.state !== 'idle' || rec.blob) { e.preventDefault(); e.returnValue = ''; } });

  $('yr').textContent = new Date().getFullYear();
  if (!MB.supported()) el.support.hidden = false;
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
})();
