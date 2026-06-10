let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playStampSound(isStampPlaced: boolean): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    if (isStampPlaced) {
      // Satisfying heavy thud (low-pass kick/stamp)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);

      // Pitch sweep down: start around 180Hz, drop quickly to 40Hz
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);
      
      // Gain envelope: fast attack, medium decay
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.7, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.start(now);
      osc.stop(now + 0.16);

      // Add a high-frequency friction click
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);

      clickOsc.frequency.setValueAtTime(800, now);
      clickOsc.frequency.exponentialRampToValueAtTime(200, now + 0.02);

      clickGain.gain.setValueAtTime(0, now);
      clickGain.gain.linearRampToValueAtTime(0.2, now + 0.002);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      clickOsc.start(now);
      clickOsc.stop(now + 0.04);
    } else {
      // Erasing/removing: a higher pitch, quick woody pop
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.connect(gain);
      gain.connect(ctx.destination);

      // Pitch sweep: fast upward then downward sweep
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(450, now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.4, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.start(now);
      osc.stop(now + 0.1);
    }
  } catch (err) {
    console.warn('Web Audio API not supported or blocked:', err);
  }
}
