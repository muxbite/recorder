/* Muxbite Recorder · shared helpers (global namespace: MB) */
window.MB = window.MB || {};

MB.$ = id => document.getElementById(id);

MB.formatTime = secs => {
  secs = Math.floor(secs);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
  return h ? String(h).padStart(2, '0') + ':' + mm + ':' + ss : mm + ':' + ss;
};

MB.formatMB = bytes => (bytes / 1048576).toFixed(1) + ' MB';

MB.pickMime = () => {
  if (!window.MediaRecorder) return '';
  const list = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  return list.find(t => MediaRecorder.isTypeSupported(t)) || '';
};

MB.fileName = ext => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `muxbite-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`;
};

MB.supported = () =>
  !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.MediaRecorder);
