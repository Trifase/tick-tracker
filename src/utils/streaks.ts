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

  // Helper to check if habit was active on a date string
  const isActiveOn = (dateStr: string) => {
    if (!habit.limitedPeriod) return true;
    if (!habit.startDate || !habit.endDate) return true;
    return dateStr >= habit.startDate && dateStr <= habit.endDate;
  };

  // 1. Calculate Current Streak
  let currentStreak = 0;
  let checkDate = new Date();
  let checkStr = getLocalYYYYMMDD(checkDate);

  const todayCompleted = isFullyCompleted(habit, todayStr);
  const yesterdayCompleted = isFullyCompleted(habit, yesterdayStr);

  if (todayCompleted && isActiveOn(todayStr)) {
    currentStreak = 1;
    // Walk backward from yesterday
    checkDate.setDate(today.getDate() - 1);
    checkStr = getLocalYYYYMMDD(checkDate);
    while (isActiveOn(checkStr) && isFullyCompleted(habit, checkStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = getLocalYYYYMMDD(checkDate);
    }
  } else if (yesterdayCompleted && isActiveOn(yesterdayStr)) {
    currentStreak = 1;
    // Walk backward from day before yesterday
    checkDate.setDate(today.getDate() - 2);
    checkStr = getLocalYYYYMMDD(checkDate);
    while (isActiveOn(checkStr) && isFullyCompleted(habit, checkStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = getLocalYYYYMMDD(checkDate);
    }
  }

  // 2. Calculate Max Streak
  const createdDate = new Date(habit.createdAt);
  let earliestDate = createdDate;
  
  Object.entries(habit.stamps).forEach(([dateStr, arr]) => {
    if (arr && arr.some(s => s === true)) {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        if (d < earliestDate) {
          earliestDate = d;
        }
      }
    }
  });

  let startDate = new Date(Math.max(earliestDate.getTime(), today.getTime() - 365 * 24 * 60 * 60 * 1000));
  if (habit.limitedPeriod && habit.startDate) {
    const limitStart = new Date(habit.startDate);
    if (limitStart > startDate) {
      startDate = limitStart;
    }
  }
  
  let maxStreak = 0;
  let runningStreak = 0;
  
  const walkDate = new Date(startDate);
  let endCheckDate = new Date(today); // We check up to today
  if (habit.limitedPeriod && habit.endDate) {
    const limitEnd = new Date(habit.endDate);
    if (limitEnd < endCheckDate) {
      endCheckDate = limitEnd;
    }
  }
  
  while (walkDate <= endCheckDate) {
    const walkStr = getLocalYYYYMMDD(walkDate);
    const completed = isFullyCompleted(habit, walkStr);
    const active = isActiveOn(walkStr);
    
    if (active && completed) {
      runningStreak++;
      if (runningStreak > maxStreak) {
        maxStreak = runningStreak;
      }
    } else if (active) {
      // If it's today and not completed yet, don't break the streak calculation for max streak yet
      if (walkStr === todayStr) {
        // Just let it be
      } else {
        runningStreak = 0;
      }
    }
    
    walkDate.setDate(walkDate.getDate() + 1);
  }

  // 3. Calculate Completion Rate
  let totalStamps = 0;
  Object.entries(habit.stamps).forEach(([dateStr, arr]) => {
    if (isActiveOn(dateStr)) {
      totalStamps += arr.filter(s => s === true).length;
    }
  });

  // Calculate expected stamps in the tracking window
  let trackingStart = earliestDate;
  if (habit.limitedPeriod && habit.startDate) {
    const habitStart = new Date(habit.startDate);
    if (habitStart > trackingStart) {
      trackingStart = habitStart;
    }
  }

  let trackingEnd = new Date(today);
  if (habit.limitedPeriod && habit.endDate) {
    const habitEnd = new Date(habit.endDate);
    if (habitEnd < trackingEnd) {
      trackingEnd = habitEnd;
    }
  }

  let diffDays = 1;
  if (trackingEnd >= trackingStart) {
    const diffTime = Math.abs(trackingEnd.getTime() - trackingStart.getTime());
    diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
  }
  const expectedStamps = diffDays * habit.frequency;
  const completionRate = expectedStamps > 0 ? Math.round((totalStamps / expectedStamps) * 100) : 0;

  return {
    currentStreak,
    maxStreak,
    completionRate: Math.min(completionRate, 100),
    totalStamps,
    expectedStamps
  };
}
