export interface Habit {
  id: string;
  name: string;
  description: string;
  frequency: number; // 1, 2, or 3
  color: 'purple' | 'emerald' | 'amber' | 'rose' | 'blue' | 'cyan' | 'orange' | 'lime' | 'pink' | 'indigo' | 'teal';
  stampIcon: 'check' | 'star' | 'heart' | 'flame' | 'smile' | 'sun' | 'moon' | 'book' | 'coffee' | 'dumbbell' | 'music' | 'pencil' | 'check-double' | 'compass' | 'cloud' | 'droplet' | 'leaf' | 'apple' | 'run' | 'bicycle' | 'brain' | 'clock' | 'lightbulb' | 'trophy' | 'gift' | 'key' | 'target' | 'tree' | 'shield' | 'sparkles';
  stamps: { [dateStr: string]: boolean[] }; // key: YYYY-MM-DD, value: array of boolean of size 'frequency'
  createdAt: string;
  limitedPeriod?: boolean;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  notes?: { [dateStr: string]: string };
}

const STORAGE_KEY = 'tick_tracker_habits';

export function getHabits(): Habit[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading habits from localStorage:', error);
    return [];
  }
}

export function saveHabits(habits: Habit[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch (error) {
    console.error('Error saving habits to localStorage:', error);
  }
}

export function addHabit(habitData: Omit<Habit, 'id' | 'stamps' | 'createdAt'>): Habit {
  const habits = getHabits();
  const newHabit: Habit = {
    ...habitData,
    id: Math.random().toString(36).substring(2, 9),
    stamps: {},
    createdAt: new Date().toISOString()
  };
  habits.push(newHabit);
  saveHabits(habits);
  return newHabit;
}

export function updateHabit(id: string, updatedFields: Partial<Omit<Habit, 'id' | 'createdAt'>>): Habit {
  const habits = getHabits();
  const index = habits.findIndex(h => h.id === id);
  if (index === -1) throw new Error('Habit not found');

  // Adjust stamp arrays if frequency changed
  const currentHabit = habits[index];
  const updatedStamps = { ...currentHabit.stamps };
  if (updatedFields.frequency !== undefined && updatedFields.frequency !== currentHabit.frequency) {
    const newFreq = updatedFields.frequency;
    Object.keys(updatedStamps).forEach(dateStr => {
      const arr = updatedStamps[dateStr] || [];
      if (arr.length > newFreq) {
        updatedStamps[dateStr] = arr.slice(0, newFreq);
      } else if (arr.length < newFreq) {
        updatedStamps[dateStr] = [...arr, ...Array(newFreq - arr.length).fill(false)];
      }
    });
  }

  const updatedHabit: Habit = {
    ...currentHabit,
    ...updatedFields,
    stamps: updatedStamps
  };
  habits[index] = updatedHabit;
  saveHabits(habits);
  return updatedHabit;
}

export function deleteHabit(id: string): void {
  const habits = getHabits();
  const filtered = habits.filter(h => h.id !== id);
  saveHabits(filtered);
}

export function toggleStamp(habitId: string, dateStr: string, stampIndex: number): Habit {
  const habits = getHabits();
  const index = habits.findIndex(h => h.id === habitId);
  if (index === -1) throw new Error('Habit not found');

  const habit = habits[index];
  const frequency = habit.frequency;

  if (!habit.stamps[dateStr]) {
    habit.stamps[dateStr] = Array(frequency).fill(false);
  }

  // Double check array length is correct
  if (habit.stamps[dateStr].length !== frequency) {
    const existing = habit.stamps[dateStr];
    if (existing.length > frequency) {
      habit.stamps[dateStr] = existing.slice(0, frequency);
    } else {
      habit.stamps[dateStr] = [...existing, ...Array(frequency - existing.length).fill(false)];
    }
  }

  // Toggle the specific stamp index
  habit.stamps[dateStr][stampIndex] = !habit.stamps[dateStr][stampIndex];

  // If all stamps are false for that day, we can clean up the key
  if (habit.stamps[dateStr].every(s => !s)) {
    delete habit.stamps[dateStr];
  }

  habits[index] = { ...habit };
  saveHabits(habits);
  return habit;
}

export function setAllStampsForDay(habitId: string, dateStr: string, isDone: boolean): Habit {
  const habits = getHabits();
  const index = habits.findIndex(h => h.id === habitId);
  if (index === -1) throw new Error('Habit not found');

  const habit = habits[index];
  const frequency = habit.frequency;

  if (isDone) {
    habit.stamps[dateStr] = Array(frequency).fill(true);
  } else {
    delete habit.stamps[dateStr];
  }

  habits[index] = { ...habit };
  saveHabits(habits);
  return habit;
}

export function mergeImportedHabits(importedHabits: Habit[]): Habit[] {
  const existingHabits = getHabits();
  const updatedHabits = [...existingHabits];

  importedHabits.forEach(imported => {
    const matchIdx = updatedHabits.findIndex(h => h.id === imported.id);
    if (matchIdx !== -1) {
      const existing = updatedHabits[matchIdx];
      const mergedStamps = { ...existing.stamps };
      Object.entries(imported.stamps || {}).forEach(([dateStr, stampsArr]) => {
        if (!mergedStamps[dateStr]) {
          mergedStamps[dateStr] = stampsArr;
        } else {
          const len = Math.max(mergedStamps[dateStr].length, stampsArr.length);
          const combined = [];
          for (let i = 0; i < len; i++) {
            combined.push(!!mergedStamps[dateStr][i] || !!stampsArr[i]);
          }
          mergedStamps[dateStr] = combined;
        }
      });

      const mergedNotes = { ...existing.notes, ...imported.notes };

      updatedHabits[matchIdx] = {
        ...existing,
        ...imported,
        id: existing.id,
        stamps: mergedStamps,
        notes: mergedNotes
      };
    } else {
      const nameMatchIdx = updatedHabits.findIndex(h => h.name.toLowerCase() === imported.name.toLowerCase());
      if (nameMatchIdx !== -1) {
        const existing = updatedHabits[nameMatchIdx];
        const mergedStamps = { ...existing.stamps };
        Object.entries(imported.stamps || {}).forEach(([dateStr, stampsArr]) => {
          if (!mergedStamps[dateStr]) {
            mergedStamps[dateStr] = stampsArr;
          } else {
            const len = Math.max(mergedStamps[dateStr].length, stampsArr.length);
            const combined = [];
            for (let i = 0; i < len; i++) {
              combined.push(!!mergedStamps[dateStr][i] || !!stampsArr[i]);
            }
            mergedStamps[dateStr] = combined;
          }
        });
        const mergedNotes = { ...existing.notes, ...imported.notes };
        updatedHabits[nameMatchIdx] = {
          ...existing,
          ...imported,
          id: existing.id,
          stamps: mergedStamps,
          notes: mergedNotes
        };
      } else {
        updatedHabits.push({
          ...imported,
          id: imported.id || 'h_' + Math.random().toString(36).substr(2, 9),
          createdAt: imported.createdAt || new Date().toISOString(),
          stamps: imported.stamps || {},
          notes: imported.notes || {}
        });
      }
    }
  });

  saveHabits(updatedHabits);
  return updatedHabits;
}

export function seedDataIfEmpty(): Habit[] {
  const habits = getHabits();
  if (habits.length > 0) return habits;

  // Let's create some awesome seed data for the last 30 days
  const today = new Date();
  const formatDate = (d: Date) => d.toISOString().split('T')[0];

  const seedHabits: Habit[] = [
    {
      id: 'h1',
      name: 'Morning Shower & Skincare',
      description: 'Refresh and take care of skin every morning.',
      frequency: 1,
      color: 'blue',
      stampIcon: 'smile',
      stamps: {},
      createdAt: new Date(today.getTime() - 40 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'h2',
      name: 'Prescription Medication',
      description: 'Take twice daily - morning and evening with food.',
      frequency: 2,
      color: 'purple',
      stampIcon: 'check',
      stamps: {},
      createdAt: new Date(today.getTime() - 40 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'h3',
      name: 'Hydration (Drink Water)',
      description: 'Drink a full glass of water 3 times a day.',
      frequency: 3,
      color: 'cyan',
      stampIcon: 'star',
      stamps: {},
      createdAt: new Date(today.getTime() - 45 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'h4',
      name: 'Gym / Cardio Exercise',
      description: 'At least 30 minutes of physical activity.',
      frequency: 1,
      color: 'rose',
      stampIcon: 'flame',
      stamps: {},
      createdAt: new Date(today.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  // Seed stamps for the past 30 days
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = formatDate(d);

    // Morning shower (frequency 1): completed 85% of days
    if (Math.random() < 0.85) {
      seedHabits[0].stamps[dateStr] = [true];
    }

    // Medication (frequency 2): completed 92% of days (highly critical)
    if (Math.random() < 0.95) {
      const stamp1 = true;
      const stamp2 = Math.random() < 0.95;
      seedHabits[1].stamps[dateStr] = [stamp1, stamp2];
    }

    // Hydration (frequency 3): varying completion
    const waterRand = Math.random();
    if (waterRand < 0.4) {
      seedHabits[2].stamps[dateStr] = [true, true, true]; // full day
    } else if (waterRand < 0.7) {
      seedHabits[2].stamps[dateStr] = [true, true, false]; // 2 times
    } else if (waterRand < 0.9) {
      seedHabits[2].stamps[dateStr] = [true, false, false]; // 1 time
    }

    // Gym (frequency 1): completed about 60% of the time, skipping some days
    // Let's create a nice gym streak of 4 days, then skip, etc.
    const dayOfWeek = d.getDay();
    if (dayOfWeek !== 2 && dayOfWeek !== 5 && Math.random() < 0.8) {
      seedHabits[3].stamps[dateStr] = [true];
    }
  }

  // Ensure current streak is alive for h1 and h2 by backfilling today/yesterday if needed
  const yesterdayStr = formatDate(new Date(today.getTime() - 24 * 60 * 60 * 1000));
  const todayStr = formatDate(today);
  
  seedHabits[0].stamps[todayStr] = [true];
  seedHabits[0].stamps[yesterdayStr] = [true];

  seedHabits[1].stamps[todayStr] = [true, true];
  seedHabits[1].stamps[yesterdayStr] = [true, true];

  saveHabits(seedHabits);
  return seedHabits;
}
