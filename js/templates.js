/* Muxbite Recorder · recording templates (presets) */
window.MB = window.MB || {};
MB.TEMPLATES = [
  { id:'stream',  name:'Stream & Gameplay', c:'green', icon:'play', desc:'Smooth 60 FPS capture with game and mic audio for highlights and clips.', fps:60, bitrate:8000000, system:true,  mic:true,  count:3 },
  { id:'tutorial',name:'Tutorial',          c:'blue',  icon:'pen', desc:'Clear screen walkthroughs with your voice over the system sound.',      fps:30, bitrate:4000000, system:true,  mic:true,  count:3 },
  { id:'meeting', name:'Meeting & Call',    c:'blue',  icon:'users', desc:'Capture both sides of a call: tab audio plus your microphone.',         fps:30, bitrate:4000000, system:true,  mic:true,  count:0 },
  { id:'present', name:'Presentation',      c:'gold',  icon:'monitor', desc:'Slides with narration, no system sounds, with a 3-second countdown.',  fps:30, bitrate:4000000, system:false, mic:true,  count:3 },
  { id:'clip',    name:'Quick Clip',        c:'grey',  icon:'zap', desc:'Tiny files for bug reports and chat. Starts instantly.',               fps:15, bitrate:1500000, system:true,  mic:false, count:0 },
  { id:'max',     name:'Max Quality',       c:'green', icon:'star', desc:'Highest bitrate at 60 FPS for editing and archiving.',                 fps:60, bitrate:8000000, system:true,  mic:false, count:3 },
  { id:'demo',    name:'Silent Demo',       c:'grey',  icon:'square', desc:'Product demos and loops with no audio at all.',                        fps:30, bitrate:4000000, system:false, mic:false, count:3 },
  { id:'voice',   name:'Voice-over',        c:'gold',  icon:'mic', desc:'Narrate over a lightweight capture. Mic only, small files.',           fps:15, bitrate:1500000, system:false, mic:true,  count:3 }
];
MB.qualityLabel = b => b >= 8000000 ? 'High' : b >= 4000000 ? 'Balanced' : 'Small';
