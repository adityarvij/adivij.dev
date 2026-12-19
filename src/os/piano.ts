/** A small, gesture-activated synth; no audio downloads or autoplay. */
let context: AudioContext | undefined;

export function playNote(note: number) {
  context ??= new AudioContext();
  const audio = context;
  void audio.resume().then(() => {
    const now = audio.currentTime;
    const voice = audio.createOscillator();
    const gain = audio.createGain();
    voice.type = 'triangle';
    voice.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    voice.connect(gain);
    gain.connect(audio.destination);
    voice.start(now);
    voice.stop(now + 0.85);
    voice.onended = () => { voice.disconnect(); gain.disconnect(); };
  }).catch(() => { /* A later click can retry if audio is unavailable. */ });
}
