export const rawPlan = [
    // PHASE 1: Warmup
    { phase: 'Warmup', name: 'Jumping Jacks', workDuration: 45, restDuration: 15, sets: 3, description: 'Jump feet wide while clapping hands overhead. Return to start.' },
    { phase: 'Warmup', name: 'High Knees', workDuration: 45, restDuration: 15, sets: 3, description: 'Run in place, driving knees up to chest level.' },
    { phase: 'Warmup', name: 'Arm Circles', workDuration: 45, restDuration: 15, sets: 2, description: 'Extend arms and make large circular motions. Forward then backward.' },
    { phase: 'Warmup', name: 'Deep Squat Hold', workDuration: 45, restDuration: 15, sets: 2, description: 'Sink hips low, keep chest up, and hold the bottom position.' },
    { phase: 'Warmup', name: 'Scapular Push-ups', workDuration: 45, restDuration: 15, sets: 3, description: 'In plank position, squeeze shoulder blades together without bending elbows.' },

    // PHASE 2: Upper Body Strength
    { phase: 'Upper Body Strength', name: 'Pull-ups', workDuration: 40, restDuration: 20, sets: 5, description: 'Hang from bar, pull chin over bar. Squeeze lats.' },
    { phase: 'Upper Body Strength', name: 'Push-ups', workDuration: 40, restDuration: 20, sets: 5, description: 'Chest to floor, keep core tight. Full lockout at top.' },
    { phase: 'Upper Body Strength', name: 'Decline Push-ups', workDuration: 40, restDuration: 20, sets: 4, description: 'Feet elevated. Lower chest to floor.' },
    { phase: 'Upper Body Strength', name: 'Pike Push-ups', workDuration: 40, restDuration: 20, sets: 4, description: 'Hips high in V-shape. Lower head towards ground.' },
    { phase: 'Upper Body Strength', name: 'Diamond Push-ups', workDuration: 40, restDuration: 20, sets: 4, description: 'Hands together forming a diamond. Focus on triceps.' },

    // PHASE 3: Legs
    { phase: 'Legs', name: 'Squats', workDuration: 45, restDuration: 15, sets: 5, description: 'Hips back and down, knees out. Depth below parallel.' },
    { phase: 'Legs', name: 'Bulgarian Split Squats', workDuration: 45, restDuration: 15, sets: 4, description: 'One foot elevated behind. Lower back knee to ground.' },
    { phase: 'Legs', name: 'Lunges', workDuration: 45, restDuration: 15, sets: 4, description: 'Step forward, 90-degree bend in both knees. Alternate legs.' },
    { phase: 'Legs', name: 'Glute Bridge', workDuration: 45, restDuration: 15, sets: 4, description: 'Lying on back, drive hips up squeezing glutes.' },
    { phase: 'Legs', name: 'Calf Raises', workDuration: 45, restDuration: 15, sets: 4, description: 'Stand on edge of step. Lower heels, then drive up on toes.' },

    // PHASE 4: Calisthenics
    { phase: 'Calisthenics', name: 'Wall Handstand Hold', workDuration: 30, restDuration: 30, sets: 5, description: 'Kick up against wall. Arms locked, core tight.' },
    { phase: 'Calisthenics', name: 'Handstand Push-ups', workDuration: 30, restDuration: 30, sets: 5, description: 'Back to wall. Lower head to floor and press up.' },
    { phase: 'Calisthenics', name: 'Pull-ups', workDuration: 30, restDuration: 30, sets: 5, description: 'Strict form. Full range of motion.' },
    { phase: 'Calisthenics', name: 'Plank Shoulder Taps', workDuration: 30, restDuration: 30, sets: 5, description: 'Plank position. Tap opposite shoulder while minimizing hip sway.' },

    // PHASE 5: Explosive
    { phase: 'Explosive', name: 'Burpees', workDuration: 40, restDuration: 20, sets: 5, description: 'Chest to floor, jump up clapping hands overhead.' },
    { phase: 'Explosive', name: 'Jump Squats', workDuration: 40, restDuration: 20, sets: 5, description: 'Squat down and explode upward into a jump.' },
    { phase: 'Explosive', name: 'Mountain Climbers', workDuration: 40, restDuration: 20, sets: 5, description: 'Plank position. Drive knees to chest rapidly.' },
    { phase: 'Explosive', name: 'Explosive Push-ups', workDuration: 40, restDuration: 20, sets: 5, description: 'Push up with enough force for hands to leave ground.' },

    // PHASE 6: Abs
    { phase: 'Abs', name: 'Leg Raises', workDuration: 40, restDuration: 20, sets: 5, description: 'Lying fast, lift legs to 90 degrees. Lower slowly.' },
    { phase: 'Abs', name: 'Reverse Crunch', workDuration: 40, restDuration: 20, sets: 5, description: 'Lift hips off floor using lower abs.' },
    { phase: 'Abs', name: 'Russian Twists', workDuration: 40, restDuration: 20, sets: 5, description: 'Seated, feet off floor. Rotate torso side to side.' },
    { phase: 'Abs', name: 'Plank', workDuration: 40, restDuration: 20, sets: 5, description: 'Elbows under shoulders. Body in straight line.' },
    { phase: 'Abs', name: 'Hollow Hold', workDuration: 40, restDuration: 20, sets: 5, description: 'Lower back glued to floor. Arms and legs extended/hovering.' },

    // PHASE 7: Grip & Pelvic
    { phase: 'Grip & Pelvic', name: 'Dead Hang', workDuration: 30, restDuration: 15, sets: 3, description: 'Hang passively from bar. Relax shoulders.' },
    { phase: 'Grip & Pelvic', name: 'Brick Hold', workDuration: 30, restDuration: 15, sets: 3, description: 'Pinch hold heavy object or weight plates.' },
    { phase: 'Grip & Pelvic', name: 'Kegels', workDuration: 30, restDuration: 15, sets: 3, description: 'Contract pelvic floor muscles. Hold and release.' },
    { phase: 'Grip & Pelvic', name: 'Neck Flexion', workDuration: 30, restDuration: 15, sets: 3, description: 'Lying on bench with head off. Tuck chin to chest.' },
];

export const generateWorkoutTimeline = () => {
    const timeline = [];

    // Initial Prep
    timeline.push({
        type: 'prep',
        phase: 'Get Ready',
        exerciseName: 'Get Ready',
        duration: 10,
        totalSets: 1,
        currentSet: 1,
        description: 'Prepare your space and equipment.'
    });

    rawPlan.forEach((exercise) => {
        for (let i = 1; i <= exercise.sets; i++) {
            // Work
            timeline.push({
                type: 'work',
                phase: exercise.phase,
                exerciseName: exercise.name,
                duration: exercise.workDuration,
                totalSets: exercise.sets,
                currentSet: i,
                description: exercise.description,
                imageUrl: exercise.imageUrl
            });

            if (exercise.restDuration > 0) {
                timeline.push({
                    type: 'rest',
                    phase: exercise.phase,
                    exerciseName: i === exercise.sets ? 'Next Exercise Prep' : 'Rest',
                    duration: exercise.restDuration,
                    totalSets: exercise.sets,
                    currentSet: i,
                    description: i === exercise.sets ? `Next: ${rawPlan[rawPlan.indexOf(exercise) + 1]?.name || 'Finished'}` : 'Breathe and recover.'
                });
            }
        }
    });

    return timeline;
};

export const WORKOUT_PLAN = generateWorkoutTimeline();
