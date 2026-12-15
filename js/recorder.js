/* Muxbite Recorder · capture + recording engine (no DOM access) */
(() => {
  class Recorder {
    constructor(events) {
      this.ev = events || {};
      this.state = 'idle';            // idle | rec | pause
      this.display = null; this.mic = null; this.ctx = null;
      this.rec = null; this.chunks = []; this.blob = null; this.url = null;
      this.t0 = 0; this.acc = 0;
    }

    elapsed() {
      return this.acc + (this.state === 'rec' ? (performance.now() - this.t0) / 1000 : 0);
    }

    bytes() { return this.chunks.reduce((a, c) => a + c.size, 0); }

    async start({ fps, system, mic, bitrate, beforeStart }) {
      this.display = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: fps },
        audio: system
      });

      let micDenied = false;
      if (mic) {
        try {
          this.mic = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true }
          });
        } catch { micDenied = true; }
      }

      const tracks = [...this.display.getVideoTracks()];
      const sources = [this.display, this.mic].filter(s => s && s.getAudioTracks().length);
      const noSystemAudio = system && !this.display.getAudioTracks().length;

      if (sources.length) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const dest = this.ctx.createMediaStreamDestination();
        sources.forEach(s =>
          this.ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(dest));
        tracks.push(...dest.stream.getAudioTracks());
      }

      if (beforeStart) {
        await beforeStart(new MediaStream(this.display.getVideoTracks()));
        if (this.display.getVideoTracks()[0].readyState === 'ended') {
          this._release();
          throw new Error('Screen sharing ended before recording started.');
        }
      }

      this.revoke();
      this.chunks = []; this.blob = null;

      const mimeType = MB.pickMime();
      this.rec = new MediaRecorder(new MediaStream(tracks), {
        mimeType: mimeType || undefined,
        videoBitsPerSecond: bitrate
      });
      this.rec.ondataavailable = e => {
        if (e.data && e.data.size) { this.chunks.push(e.data); this.ev.onData && this.ev.onData(this.bytes()); }
      };
      this.rec.onstop = () => this._finish();
      this.display.getVideoTracks()[0].addEventListener('ended', () => this.stop());

      this.acc = 0; this.t0 = performance.now(); this.state = 'rec';
      this.rec.start(1000);
      this.ev.onState && this.ev.onState(this.state);
      return {
        videoStream: new MediaStream(this.display.getVideoTracks()),
        micDenied, noSystemAudio
      };
    }

    togglePause() {
      if (this.state === 'rec') { this.acc = this.elapsed(); this.rec.pause(); this.state = 'pause'; }
      else if (this.state === 'pause') { this.t0 = performance.now(); this.rec.resume(); this.state = 'rec'; }
      this.ev.onState && this.ev.onState(this.state);
    }

    stop() {
      if (this.state === 'idle') return;
      if (this.state === 'rec') this.acc = this.elapsed();
      this.state = 'idle';
      if (this.rec && this.rec.state !== 'inactive') this.rec.stop();
      this._release();
      this.ev.onState && this.ev.onState(this.state);
    }

    _release() {
      [this.display, this.mic].forEach(s => s && s.getTracks().forEach(t => t.stop()));
      this.display = this.mic = null;
      if (this.ctx) { this.ctx.close().catch(() => {}); this.ctx = null; }
    }

    _finish() {
      this.blob = new Blob(this.chunks, { type: this.rec.mimeType || 'video/webm' });
      this.url = URL.createObjectURL(this.blob);
      this.ev.onFinish && this.ev.onFinish({ url: this.url, blob: this.blob, duration: this.acc });
    }

    cancel() { this._release(); }

    revoke() { if (this.url) { URL.revokeObjectURL(this.url); this.url = null; } }

    discard() { this.revoke(); this.blob = null; this.chunks = []; this.acc = 0; }

    save() {
      if (!this.blob) return;
      const a = document.createElement('a');
      a.href = this.url;
      a.download = MB.fileName(this.blob.type.includes('mp4') ? 'mp4' : 'webm');
      document.body.appendChild(a); a.click(); a.remove();
    }
  }
  MB.Recorder = Recorder;
})();
