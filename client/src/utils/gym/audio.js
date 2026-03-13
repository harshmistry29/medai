const getAudioContext = () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    return new AudioContext();
};

let audioCtx = null;

const initAudio = () => {
    if (!audioCtx) {
        audioCtx = getAudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
};

const playTone = (freq, type, duration, vol = 0.1) => {
    try {
        const ctx = initAudio();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        gain.gain.setValueAtTime(vol, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) {
        console.warn('Audio play failed:', e);
    }
};

export const playStartBeep = () => playTone(880, 'sine', 0.15, 0.2); // A5
export const playRestBeep = () => playTone(440, 'sine', 0.3, 0.2); // A4
export const playPhaseBeep = () => {
    playTone(1200, 'square', 0.1, 0.1);
    setTimeout(() => playTone(1200, 'square', 0.1, 0.1), 150);
};
export const playCompleteBeep = () => {
    playTone(500, 'sine', 0.1, 0.2);
    setTimeout(() => playTone(800, 'sine', 0.1, 0.2), 150);
    setTimeout(() => playTone(1200, 'sine', 0.4, 0.2), 300);
};
