import { create } from 'zustand';
import { WORKOUT_PLAN } from '../../data/gym/workoutPlan';
import { TimerEngine } from '../../utils/gym/timerEngine';
import { playStartBeep, playPhaseBeep, playRestBeep, playCompleteBeep } from '../../utils/gym/audio';

// Timer instance (singleton-ish within module scope)
let timer;

export const useWorkoutStore = create((set, get) => ({
    status: 'idle',
    currentStepIndex: 0,
    currentStep: null,
    nextStep: null,
    remainingMs: 0,
    stepProgress: 0,
    totalProgress: 0,

    init: () => {
        // Initialize timer
        timer = new TimerEngine(
            (ms, progress) => get().tick(ms, progress),
            () => get().completeStep()
        );

        const firstStep = WORKOUT_PLAN[0];
        const nextStep = WORKOUT_PLAN[1] || null;

        set({
            status: 'idle',
            currentStepIndex: 0,
            currentStep: firstStep,
            nextStep: nextStep,
            remainingMs: firstStep.duration * 1000,
            stepProgress: 0,
            totalProgress: 0
        });

        // Pre-load timer with first step
        timer.init(firstStep.duration);
    },

    togglePlay: () => {
        const { status } = get();
        if (status === 'running') {
            timer.pause();
            set({ status: 'paused' });
        } else if (status === 'paused' || status === 'idle') {
            // If idle, start. If paused, resume.
            if (status === 'idle') playStartBeep();

            timer.start();
            set({ status: 'running' });
        }
    },

    skip: () => {
        get().completeStep();
    },

    restart: () => {
        if (timer) timer.pause();
        get().init();
    },

    cleanup: () => {
        if (timer) timer.pause();
    },

    resetCurrentStep: () => {
        const { currentStep, status } = get();
        if (!currentStep) return;

        timer.init(currentStep.duration);
        if (status === 'running') {
            timer.start();
        } else {
            set({ remainingMs: currentStep.duration * 1000, stepProgress: 0 });
        }
    },

    tick: (ms, progress) => {
        set({ remainingMs: ms, stepProgress: progress });
    },

    completeStep: () => {
        const { currentStepIndex } = get();
        const nextIndex = currentStepIndex + 1;

        if (nextIndex >= WORKOUT_PLAN.length) {
            set({ status: 'completed', remainingMs: 0, stepProgress: 1, totalProgress: 1 });
            playCompleteBeep();
            return;
        }

        const nextStepItem = WORKOUT_PLAN[nextIndex];
        const followingStepItem = WORKOUT_PLAN[nextIndex + 1] || null;
        const totalSteps = WORKOUT_PLAN.length;

        // Audio Cues
        if (nextStepItem.type === 'rest') {
            playRestBeep();
        } else if (nextStepItem.phase !== WORKOUT_PLAN[currentStepIndex].phase) {
            playPhaseBeep();
        } else {
            playStartBeep();
        }

        set({
            currentStepIndex: nextIndex,
            currentStep: nextStepItem,
            nextStep: followingStepItem,
            remainingMs: nextStepItem.duration * 1000,
            stepProgress: 0,
            totalProgress: nextIndex / totalSteps
        });

        // Reset and Start Timer for next step immediately
        timer.init(nextStepItem.duration);
        timer.start();
    }
}));
