let context: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let volume = .35;
const voices = new Set<OscillatorNode>();
export function configureAudio(on: boolean, level: number) {
 enabled = on; volume = level;
 if (master && context) master.gain.setTargetAtTime(on ? level : 0, context.currentTime, .02);
 if (!on) voices.forEach(v => { try { v.stop(); } catch { /* already ended */ } });
}
export function playSound(kind: 'scan' | 'tap' | 'coin' | 'success' | 'hint') {
 if (!enabled) return;
 try {
  if (!context) { const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AudioCtor) return; context = new AudioCtor(); master = context.createGain(); master.gain.value = volume; master.connect(context.destination); }
  if (context.state === 'suspended') void context.resume().catch(() => {});
  const tones = kind === 'success' ? [523.25, 659.25, 783.99, 1046.5] : kind === 'scan' ? [880, 1320] : kind === 'coin' ? [987.77, 1318.51] : kind === 'hint' ? [440, 523.25] : [660];
  const now = context.currentTime;
  tones.forEach((hz, i) => {
   const osc = context!.createOscillator(), gain = context!.createGain();
   const start = now + i * (kind === 'success' ? .13 : .085), duration = kind === 'success' ? .28 : .13;
   osc.type = 'sine'; osc.frequency.value = hz; gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(.26, start + .008); gain.gain.exponentialRampToValueAtTime(.001, start + duration);
   osc.connect(gain); gain.connect(master!); voices.add(osc); osc.start(start); osc.stop(start + duration + .02); osc.onended = () => { voices.delete(osc); osc.disconnect(); gain.disconnect(); };
  });
 } catch { /* Sound is optional; the game remains fully usable. */ }
}
