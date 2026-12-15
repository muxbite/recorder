/* Muxbite Recorder · UI wiring */
(() => {
  const $ = MB.$;
  const el = {
    video:$('preview'), empty:$('empty'), hud:$('hud'), clock:$('clock'), size:$('size'), count:$('count'),
    start:$('btnStart'), pause:$('btnPause'), stop:$('btnStop'), dl:$('btnDownload'), clr:$('btnDiscard'),
    msg:$('msg'), stage:$('stage'), fs:$('fs'), win:$('winState'), chips:$('tplChips'), grid:$('tplGrid'),
    sys:$('optSystem'), mic:$('optMic'), q:$('optQuality'), fps:$('optFps'), cd:$('optCount'),
    support:$('support'), theme:$('themeBtn')
  };
  const opts = [el.sys, el.mic, el.q, el.fps, el.cd];
  let timer = null, busy = false, saved = false, active = null;

  const say = (t, c) => { el.msg.textContent = t || ''; el.msg.className = 'msg' + (c ? ' ' + c : ''); };

  /* templates */
  const specs = t => [t.fps + ' FPS', MB.qualityLabel(t.bitrate),
    t.system && t.mic ? 'System + mic' : t.system ? 'System audio' : t.mic ? 'Mic only' : 'No audio'];

  function applyTemplate(id) {
    const t = MB.TEMPLATES.find(x => x.id === id); if (!t) return;
    el.fps.value = t.fps; el.q.value = t.bitrate; el.sys.checked = t.system; el.mic.checked = t.mic; el.cd.value = t.count;
    active = id; renderChips();
    say(`Template “${t.name}” applied. Press Start recording.`, 'ok');
  }
  function renderChips() {
    el.chips.innerHTML = '';
    MB.TEMPLATES.forEach(t => {
      const b = document.createElement('button');
      b.className = 'chip' + (t.id === active ? ' on' : ''); b.textContent = t.name; b.disabled = rec.state !== 'idle' || busy;
      b.onclick = () => applyTemplate(t.id); el.chips.appendChild(b);
    });
  }
  MB.TEMPLATES.forEach(t => {
    const b = document.createElement('button');
    b.className = 'tcard c-' + t.c;
    b.innerHTML = `<span class="ti">${t.icon}</span><h3>${t.name}</h3><p>${t.desc}</p>` +
      `<div class="specs">${specs(t).map(s => `<span>${s}</span>`).join('')}</div><span class="use">Use template →</span>`;
    b.onclick = () => { applyTemplate(t.id); $('recorder').scrollIntoView({ behavior: 'smooth' }); };
    el.grid.appendChild(b);
  });

  /* recorder */
  const rec = new MB.Recorder({
    onData: n => { el.size.textContent = MB.formatMB(n); },
    onState: s => { if (s === 'idle') clearInterval(timer); render(); },
    onFinish: ({ url, blob, duration }) => {
      el.video.srcObject = null; el.video.src = url; el.video.muted = false; el.video.controls = true;
      saved = true; say(`Ready: ${MB.formatTime(duration)} · ${MB.formatMB(blob.size)}. Download before you close this tab.`, 'ok'); render();
    }
  });

  function render() {
    const idle = rec.state === 'idle', paused = rec.state === 'pause';
    el.start.disabled = !idle || busy || !MB.supported();
    el.pause.disabled = idle; el.stop.disabled = idle;
    el.pause.textContent = paused ? 'Resume' : 'Pause';
    el.dl.disabled = !(rec.blob && idle); el.clr.disabled = !(rec.blob && idle);
    opts.forEach(o => o.disabled = !idle || busy);
    el.hud.classList.toggle('on', !idle); el.hud.classList.toggle('paused', paused);
    const st = rec.state === 'rec' ? ['Recording', 'rec'] : paused ? ['Paused', 'pause'] : busy ? ['Get ready', 'pause'] : rec.blob ? ['Saved in memory', 'done'] : ['Ready', ''];
    el.win.textContent = st[0]; el.win.className = 'win-s ' + st[1];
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
          el.empty.style.display = 'none'; $('recorder').scrollIntoView({ behavior: 'smooth', block: 'center' });
          await countdown(+el.cd.value);
        }
      });
      busy = false; saved = false;
      el.clock.textContent = '00:00'; el.size.textContent = '';
      clearInterval(timer); timer = setInterval(() => { el.clock.textContent = MB.formatTime(rec.elapsed()); }, 250);
      if (r.micDenied) say('Microphone blocked. Recording without it.', 'err');
      else if (r.noSystemAudio) say('No system audio shared. Tick “Share audio” in the picker (best with a Chrome tab).', 'err');
      render();
    } catch (e) {
      busy = false; rec.cancel(); el.count.classList.remove('on');
      el.video.srcObject = null; if (!rec.blob) el.empty.style.display = '';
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

  /* theme: light by default */
  el.theme.onclick = () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = dark ? '#000000' : '#ffffff';
    try { localStorage.setItem('mb-theme', dark ? 'dark' : 'light'); } catch (e) {}
  };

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
  render();
})();
