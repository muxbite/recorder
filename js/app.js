/* Muxbite Recorder · UI wiring */
(() => {
  const $ = MB.$;
  const el = {
    video: $('preview'), empty: $('empty'), hud: $('hud'), clock: $('clock'), size: $('size'),
    start: $('btnStart'), pause: $('btnPause'), stop: $('btnStop'),
    dl: $('btnDownload'), clr: $('btnDiscard'), msg: $('msg'), stage: $('stage'), fs: $('fs'),
    opts: ['optSystem', 'optMic', 'optQuality', 'optFps'].map($)
  };
  let timer = null;

  const say = (text, cls) => { el.msg.textContent = text || ''; el.msg.className = 'msg' + (cls ? ' ' + cls : ''); };

  const rec = new MB.Recorder({
    onData: bytes => { el.size.textContent = MB.formatMB(bytes); },
    onState: state => { render(); if (state === 'idle') clearInterval(timer); },
    onFinish: ({ url, blob, duration }) => {
      el.video.srcObject = null; el.video.src = url; el.video.muted = false; el.video.controls = true;
      say(`Ready: ${MB.formatTime(duration)} · ${MB.formatMB(blob.size)}. Download before you close this tab.`, 'ok');
      render();
    }
  });

  function render() {
    const idle = rec.state === 'idle', paused = rec.state === 'pause';
    el.start.disabled = !idle;
    el.pause.disabled = idle; el.stop.disabled = idle;
    el.pause.textContent = paused ? 'Resume' : 'Pause';
    el.dl.disabled = !(rec.blob && idle); el.clr.disabled = !(rec.blob && idle);
    el.opts.forEach(o => o.disabled = !idle);
    el.hud.classList.toggle('on', !idle);
    el.hud.classList.toggle('paused', paused);
    document.title = rec.state === 'rec' ? '● Recording · Muxbite' : paused ? 'Paused · Muxbite' : 'Muxbite Recorder';
  }

  async function start() {
    say('');
    if (!MB.supported()) { say('This browser can\u2019t record screens. Use desktop Chrome, Edge, Firefox or Safari.', 'err'); return; }
    try {
      const r = await rec.start({
        fps: +$('optFps').value,
        system: $('optSystem').checked,
        mic: $('optMic').checked,
        bitrate: +$('optQuality').value
      });
      el.video.srcObject = r.videoStream; el.video.muted = true; el.video.controls = false;
      el.video.play().catch(() => {});
      el.empty.style.display = 'none';
      el.clock.textContent = '00:00'; el.size.textContent = '';
      clearInterval(timer);
      timer = setInterval(() => { el.clock.textContent = MB.formatTime(rec.elapsed()); }, 250);
      if (r.micDenied) say('Microphone blocked. Recording without it.', 'err');
      else if (r.noSystemAudio) say('No system audio shared. Tick \u201CShare audio\u201D in the picker (best with a Chrome tab).', 'err');
    } catch (e) {
      rec.stop();
      say(e && e.name === 'NotAllowedError'
        ? 'Screen share was cancelled. Press Start recording and choose a source.'
        : 'Could not start: ' + (e && e.message), 'err');
    }
  }

  function discard() {
    rec.discard();
    el.video.removeAttribute('src'); el.video.load(); el.video.controls = false;
    el.empty.style.display = ''; el.clock.textContent = '00:00'; el.size.textContent = '';
    say(''); render();
  }

  function toggleFullscreen() {
    const d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    } else {
      const f = el.stage.requestFullscreen || el.stage.webkitRequestFullscreen;
      if (f) { const p = f.call(el.stage); if (p && p.catch) p.catch(() => {}); }
    }
  }

  el.start.onclick = start;
  el.pause.onclick = () => rec.togglePause();
  el.stop.onclick = () => rec.stop();
  el.dl.onclick = () => rec.save();
  el.clr.onclick = discard;
  el.fs.onclick = toggleFullscreen;

  addEventListener('keydown', e => {
    if (!e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'r') { e.preventDefault(); rec.state === 'idle' ? start() : rec.stop(); }
    if (k === 'p') { e.preventDefault(); rec.togglePause(); }
  });
  addEventListener('beforeunload', e => {
    if (rec.state !== 'idle' || rec.blob) { e.preventDefault(); e.returnValue = ''; }
  });

  render();
})();
