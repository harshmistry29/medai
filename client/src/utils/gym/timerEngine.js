export class TimerEngine {
    constructor(onTick, onComplete) {
        this.rafId = null;
        this.endTime = 0;
        this.remainingMs = 0;
        this.totalDurationMs = 0;
        this.isRunning = false;
        this.lastEmittedDecisecond = -1;
        this.onTick = onTick;
        this.onComplete = onComplete;
    }

    init(seconds) {
        this.pause();
        this.totalDurationMs = seconds * 1000;
        this.remainingMs = this.totalDurationMs;
        this.lastEmittedDecisecond = -1;
        this.updateTick();
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.endTime = Date.now() + this.remainingMs;
        this.loop();
    }

    pause() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (!this.isRunning) return;
        this.isRunning = false;
        this.remainingMs = Math.max(0, this.endTime - Date.now());
    }

    getTime() {
        if (this.isRunning) {
            return Math.max(0, this.endTime - Date.now());
        }
        return this.remainingMs;
    }

    updateTick() {
        const currentMs = this.getTime();
        const progress = this.totalDurationMs > 0 ? 1 - (currentMs / this.totalDurationMs) : 0;
        this.onTick(currentMs, progress);
    }

    loop = () => {
        if (!this.isRunning) return;

        const currentMs = Math.max(0, this.endTime - Date.now());
        const decisecond = Math.ceil(currentMs / 100);

        // Emit store updates at ~10Hz instead of 60Hz to avoid unnecessary React renders
        if (decisecond !== this.lastEmittedDecisecond || currentMs <= 0) {
            this.lastEmittedDecisecond = decisecond;
            const progress = this.totalDurationMs > 0 ? 1 - (currentMs / this.totalDurationMs) : 0;
            this.onTick(currentMs, progress);
        }

        if (currentMs <= 0) {
            this.isRunning = false;
            this.remainingMs = 0;
            this.rafId = null;
            this.onComplete();
        } else {
            this.rafId = requestAnimationFrame(this.loop);
        }
    };
}
