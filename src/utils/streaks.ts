import type { Habit } from './storage';

export function getLocalYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface HabitStats {
  currentStreak: number;
  maxStreak: number;
  completionRate: number; // 0 to 100
  totalStamps: number;
  expectedStamps: number;
}

// Check if a habit is fully completed on a given date string
export function isFullyCompleted(habit: Habit, dateStr: string): boolean {
  const stamps = habit.stamps[dateStr];
  if (!stamps) return false;
  // It must have the array filled with true and length matches the habit's frequency
  return stamps.length === habit.frequency && stamps.every(s => s === true);
}

// Check if a habit has at least one stamp on a given date string (partially completed)
export function isPartiallyCompleted(habit: Habit, dateStr: string): boolean {
  const stamps = habit.stamps[dateStr];
  if (!stamps) return false;
  return stamps.some(s => s === true);
}

// Calculate stats for a single habit
export function calculateHabitStats(habit: Habit): HabitStats {
  const today = new Date();
  const todayStr = getLocalYYYYMMDD(today);
  
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = getLocalYYYYMMDD(yesterday);

  // 1. Calculate Current Streak
  let currentStreak = 0;
  let checkDate = new Date();
  let checkStr = getLocalYYYYMMDD(checkDate);

  const todayCompleted = isFullyCompleted(habit, todayStr);
  const yesterdayCompleted = isFullyCompleted(habit, yesterdayStr);

  if (todayCompleted) {
    currentStreak = 1;
    // Walk backward from yesterday
    checkDate.setDate(today.getDate() - 1);
    checkStr = getLocalYYYYMMDD(checkDate);
    while (isFullyCompleted(habit, checkStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = getLocalYYYYMMDD(checkDate);
    }
  } else if (yesterdayCompleted) {
    currentStreak = 1;
    // Walk backward from day before yesterday
    checkDate.setDate(today.getDate() - 2);
    checkStr = getLocalYYYYMMDD(checkDate);
    while (isFullyCompleted(habit, checkStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = getLocalYYYYMMDD(checkDate);
    }
  }

  // 2. Calculate Max Streak
  // Find oldest date we care about: either createdAt or 365 days ago, whichever is newer
  const createdDate = new Date(habit.createdAt);
  const startDate = new Date(Math.max(createdDate.getTime(), today.getTime() - 365 * 24 * 60 * 60 * 1000));
  
  let maxStreak = 0;
  let runningStreak = 0;
  
  const walkDate = new Date(startDate);
  const endCheckDate = new Date(today); // We check up to today
  
  while (walkDate <= endCheckDate) {
    const walkStr = getLocalYYYYMMDD(walkDate);
    const completed = isFullyCompleted(habit, walkStr);
    
    if (completed) {
      runningStreak++;
      if (runningStreak > maxStreak) {
        maxStreak = runningStreak;
      }
    } else {
      // If it's today and not completed yet, don't break the streak calculation for max streak yet
      if (walkStr === todayStr) {
        // Just let it be, the max streak is what it was
      } else {
        runningStreak = 0;
      }
    }
    
    walkDate.setDate(walkDate.getDate() + 1);
  }

  // 3. Calculate Completion Rate
  // Calculate total stamps placed
  let totalStamps = 0;
  Object.values(habit.stamps).forEach(arr => {
    totalStamps += arr.filter(s => s === true).length;
  });

  // Calculate expected stamps since creation
  // We calculate days from creation to today
  const diffTime = Math.abs(today.getTime() - createdDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1; // At least 1 day
  const expectedStamps = diffDays * habit.frequency;

  const completionRate = expectedStamps > 0 ? Math.round((totalStamps / expectedStamps) * 100) : 0;

  return {
    currentStreak,
    maxStreak,
    completionRate: Math.min(completionRate, 100), // Cap at 100% just in case of timezone overlap
    totalStamps,
    expectedStamps
  };
}
