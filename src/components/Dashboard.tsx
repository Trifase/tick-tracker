import React, { useState } from 'react';
import type { Habit } from '../utils/storage';
import { calculateHabitStats, getLocalYYYYMMDD, isFullyCompleted } from '../utils/streaks';
import { playStampSound } from '../utils/audio';
import { ICONS } from './HabitModal';

interface DashboardProps {
  habits: Habit[];
  onToggleStamp: (habitId: string, dateStr: string, stampIndex: number) => void;
  onToggleAllStamps: (habitId: string, dateStr: string, isDone: boolean) => void;
  setActiveId: (id: string) => void;
}

type DashboardTab = 'weekly' | 'monthly' | 'yearly';

export const Dashboard: React.FC<DashboardProps> = ({
  habits,
  onToggleStamp,
  onToggleAllStamps,
  setActiveId
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('monthly');
  const [selectedDate, setSelectedDate] = useState<{ date: Date; dateStr: string } | null>(null);
  const [globalTooltip, setGlobalTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  // Navigation anchors
  const [weeklyAnchor, setWeeklyAnchor] = useState(new Date());
  const [monthlyAnchor, setMonthlyAnchor] = useState(new Date());

  const today = new Date();
  const todayStr = getLocalYYYYMMDD(today);

  // Helper to check if a habit is active on a specific date
  const isHabitActiveOnDate = (habit: Habit, dateStr: string) => {
    if (!habit.limitedPeriod) return true;
    if (!habit.startDate || !habit.endDate) return true;
    return dateStr >= habit.startDate && dateStr <= habit.endDate;
  };

  // Helper to render stamp icons
  const getStampIconSVG = (key: string) => {
    const found = ICONS.find(ico => ico.key === key);
    return found ? found.svg : ICONS[0].svg;
  };

  // Stats
  const totalHabits = habits.length;
  const activeHabitsToday = habits.filter(h => isHabitActiveOnDate(h, todayStr));
  const stampsToday = activeHabitsToday.reduce((acc, h) => {
    const list = h.stamps[todayStr] || [];
    return acc + list.filter(Boolean).length;
  }, 0);
  const maxStampsPossibleToday = activeHabitsToday.reduce((acc, h) => acc + h.frequency, 0);

  // Calculate perfect days streak
  const calculatePerfectDaysStreak = (): { current: number; max: number } => {
    if (habits.length === 0) return { current: 0, max: 0 };
    
    const isDayPerfect = (dateStr: string): boolean => {
      const activeOnDay = habits.filter(h => isHabitActiveOnDate(h, dateStr));
      if (activeOnDay.length === 0) return false;
      return activeOnDay.every(h => isFullyCompleted(h, dateStr));
    };

    let current = 0;
    let max = 0;
    let running = 0;
    
    const checkDate = new Date();
    const todayFormatted = getLocalYYYYMMDD(checkDate);
    
    const walk = new Date();
    const yest = new Date();
    yest.setDate(checkDate.getDate() - 1);
    const yesterdayFormatted = getLocalYYYYMMDD(yest);

    if (isDayPerfect(todayFormatted)) {
      current = 1;
      walk.setDate(checkDate.getDate() - 1);
      while (isDayPerfect(getLocalYYYYMMDD(walk))) {
        current++;
        walk.setDate(walk.getDate() - 1);
      }
    } else if (isDayPerfect(yesterdayFormatted)) {
      current = 1;
      walk.setDate(checkDate.getDate() - 2);
      while (isDayPerfect(getLocalYYYYMMDD(walk))) {
        current++;
        walk.setDate(walk.getDate() - 1);
      }
    }

    // Max streak (90 days)
    const oldestDate = new Date();
    oldestDate.setDate(checkDate.getDate() - 90);
    const walkForward = new Date(oldestDate);
    while (walkForward <= checkDate) {
      const dateStr = getLocalYYYYMMDD(walkForward);
      const isPerfect = isDayPerfect(dateStr);
      if (isPerfect) {
        running++;
        if (running > max) max = running;
      } else {
        if (dateStr !== todayFormatted) {
          running = 0;
        }
      }
      walkForward.setDate(walkForward.getDate() + 1);
    }
    return { current, max };
  };

  const perfectStreak = calculatePerfectDaysStreak();

  // Weekly Planner Grid Generation
  const getStartOfWeek = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const startOfWeek = getStartOfWeek(weeklyAnchor);
  const weekDays: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    weekDays.push(d);
  }

  const navigateWeek = (offset: number) => {
    const newDate = new Date(weeklyAnchor);
    newDate.setDate(weeklyAnchor.getDate() + offset * 7);
    setWeeklyAnchor(newDate);
  };

  // Monthly Planner Grid Generation
  const getCalendarDays = (anchor: Date) => {
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDay.getDay();
    const adjStartDay = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
    const totalDays = lastDay.getDate();
    
    const daysArray: Array<{ date: Date; isCurrentMonth: boolean }> = [];
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = adjStartDay - 1; i >= 0; i--) {
      daysArray.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false
      });
    }
    for (let i = 1; i <= totalDays; i++) {
      daysArray.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }
    const remaining = 42 - daysArray.length;
    for (let i = 1; i <= remaining; i++) {
      daysArray.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }
    return daysArray;
  };

  const navigateMonth = (offset: number) => {
    setMonthlyAnchor(new Date(monthlyAnchor.getFullYear(), monthlyAnchor.getMonth() + offset, 1));
  };

  // Yearly heatmap grid generation (Trailing 371 days ending today)
  const getYearlyGrid = () => {
    const gridDays: Date[] = [];
    const todayDayOfWeek = today.getDay();
    const totalCells = 371; // 53 weeks
    const startDate = new Date(today.getTime() - (totalCells - 1 - todayDayOfWeek) * 24 * 60 * 60 * 1000);
    const walkDate = new Date(startDate);
    const startDay = walkDate.getDay();
    if (startDay !== 0) {
      walkDate.setDate(walkDate.getDate() - startDay);
    }
    while (walkDate <= today) {
      gridDays.push(new Date(walkDate));
      walkDate.setDate(walkDate.getDate() + 1);
    }
    const weeksList: Date[][] = [];
    for (let i = 0; i < gridDays.length; i += 7) {
      weeksList.push(gridDays.slice(i, i + 7));
    }
    return weeksList;
  };

  const yearlyWeeks = getYearlyGrid();

  const getMonthLabels = (weeksData: Date[][]) => {
    const labels: Array<{ text: string; colIndex: number }> = [];
    let lastMonth = -1;
    weeksData.forEach((week, colIdx) => {
      const firstDay = week[0];
      if (firstDay) {
        const currentMonth = firstDay.getMonth();
        if (currentMonth !== lastMonth) {
          labels.push({
            text: firstDay.toLocaleString('en-US', { month: 'short' }),
            colIndex: colIdx
          });
          lastMonth = currentMonth;
        }
      }
    });
    const filteredLabels: typeof labels = [];
    labels.forEach((lbl, idx) => {
      if (idx === 0 || lbl.colIndex - filteredLabels[filteredLabels.length - 1].colIndex > 2) {
        filteredLabels.push(lbl);
      }
    });
    return filteredLabels;
  };

  const yearlyMonthLabels = getMonthLabels(yearlyWeeks);

  // Unified click handler for interactive calendar views
  const handleStampClick = (
    habitId: string,
    dateStr: string,
    index: number,
    isCurrentlyStamped: boolean,
    prefix: 'weekly' | 'monthly' | 'popover'
  ) => {
    playStampSound(!isCurrentlyStamped);
    onToggleStamp(habitId, dateStr, index);

    const elementId = `${prefix}-stamp-${habitId}-${dateStr}-${index}`;
    const ripple = document.getElementById(`ripple-${elementId}`);
    if (ripple) {
      ripple.classList.remove('active');
      void ripple.offsetWidth;
      ripple.classList.add('active');
    }
  };

  return (
    <div style={styles.container}>
      
      {/* Header and Stats */}
      <header style={styles.header}>
        <div>
          <h2 style={styles.title}>Welcome Back</h2>
          <p style={styles.subtitle}>
            {today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>

        {totalHabits > 0 && perfectStreak.current > 0 && (
          <div className="badge badge-streak" style={styles.perfectBadge}>
            <svg viewBox="0 0 24 24" width="16" height="16">
              <path d="M13.5 2C13.5 2 12 4.5 10.5 6c-1.5 1.5-2.5 3.5-2.5 5.5C8 16 11.5 19.5 16 19.5c4.5 0 7.5-3.5 7.5-7.5 0-3-1.5-5.5-3.5-7-1.5 1.5-2.5 3-2.5 5.5 0 2-1 3.5-3 3.5s-2-2-2-3c0-3.5 2.5-6.5 2.5-9z"/>
            </svg>
            <span>{perfectStreak.current} Day Perfect Streak!</span>
          </div>
        )}
      </header>

      {/* Global stats section */}
      <section style={styles.statsRow}>
        <div className="glass-panel" style={styles.statCard}>
          <span style={styles.statLabel}>Active Habits</span>
          <span style={styles.statVal}>{totalHabits}</span>
        </div>
        <div className="glass-panel" style={styles.statCard}>
          <span style={styles.statLabel}>Today's Stamp Progress</span>
          <span style={styles.statVal}>
            {stampsToday}<span style={styles.statMuted}>/{maxStampsPossibleToday}</span>
          </span>
          <div style={styles.progressBarBg}>
            <div 
              style={{
                ...styles.progressBarFill,
                width: maxStampsPossibleToday > 0 ? `${(stampsToday / maxStampsPossibleToday) * 100}%` : '0%'
              }}
            />
          </div>
        </div>
        <div className="glass-panel" style={styles.statCard}>
          <span style={styles.statLabel}>Perfect Streak (All Habits)</span>
          <span style={styles.statVal}>
            {perfectStreak.current}<span style={styles.statLabelSub}> days</span>
          </span>
          <span style={styles.statSubText}>Personal Best: {perfectStreak.max} days</span>
        </div>
      </section>

      {/* Today's Status section (ALWAYS VISIBLE & COMPACT) */}
      {totalHabits > 0 && (
        <section style={styles.todayProgressContainer} className="glass-panel">
          <h3 style={styles.todayProgressTitle}>Today's Progress</h3>
          <div style={styles.todayProgressRow}>
            {habits.filter(h => isHabitActiveOnDate(h, todayStr)).map((habit) => {
              const dayStamps = habit.stamps[todayStr] || Array(habit.frequency).fill(false);
              const completedCount = dayStamps.filter(Boolean).length;
              const isDone = completedCount === habit.frequency;

              return (
                <div 
                  key={habit.id} 
                  className={`glass-panel habit-color-${habit.color}`}
                  style={{
                    ...styles.todayProgressCard,
                    borderColor: isDone ? 'var(--theme-color)' : 'var(--border-color)',
                    boxShadow: isDone ? '0 0 10px var(--theme-glow)' : 'none',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    playStampSound(!isDone);
                    onToggleAllStamps(habit.id, todayStr, !isDone);
                  }}
                  title="Click to toggle completion for today"
                >
                  <span 
                    style={styles.todayProgressHabitName}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveId(habit.id);
                    }}
                    title="Click to view details"
                  >
                    {habit.name}
                  </span>
                  
                  <div style={styles.todayProgressStampsBar}>
                    {Array.from({ length: habit.frequency }).map((_, idx) => {
                      const isStamped = !!dayStamps[idx];
                      return (
                        <div
                          key={idx}
                          className={`today-stamp-dot ${isStamped ? 'stamped' : 'unstamped'}`}
                          style={{
                            width: '20px',
                            height: '20px',
                            opacity: isStamped ? 1 : 0.2
                          }}
                        >
                          <svg viewBox="0 0 24 24" style={{ width: '65%', height: '65%', fill: isStamped ? '#000000' : 'var(--text-muted)' }}>
                            {getStampIconSVG(habit.stampIcon)}
                          </svg>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* View Switcher Dashboard Tabs */}
      <div className="view-tabs" style={styles.tabsRow}>
        <button
          onClick={() => setActiveTab('monthly')}
          className={`tab-btn ${activeTab === 'monthly' ? 'active' : ''}`}
        >
          Monthly Calendar
        </button>
        <button
          onClick={() => setActiveTab('weekly')}
          className={`tab-btn ${activeTab === 'weekly' ? 'active' : ''}`}
        >
          Weekly Planner
        </button>
        <button
          onClick={() => setActiveTab('yearly')}
          className={`tab-btn ${activeTab === 'yearly' ? 'active' : ''}`}
        >
          Yearly Planner
        </button>
      </div>

      {totalHabits === 0 ? (
        <div className="glass-panel" style={styles.emptyContainer}>
          <h3>Start your tracking journey!</h3>
          <p>You don't have any habits configured yet. Create a habit in the sidebar to begin.</p>
        </div>
      ) : (
        <div style={styles.tabContent}>
          
          {/* TAB 1: Global Weekly View (planner card layout) */}
          {activeTab === 'weekly' && (
            <div className="weekly-planner-container">
              <div style={styles.calendarHeader}>
                <div style={styles.navGroup}>
                  <button onClick={() => navigateWeek(-1)} style={styles.navBtn} title="Previous Week">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                  </button>
                  <button onClick={() => setWeeklyAnchor(new Date())} style={styles.todayBtn}>
                    This Week
                  </button>
                  <button onClick={() => navigateWeek(1)} style={styles.navBtn} title="Next Week">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </button>
                </div>
                <span style={styles.rangeText}>
                  {startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(startOfWeek.getTime() + 6 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>

              <div className="weekly-planner-grid">
                {weekDays.map((day, dayIdx) => {
                  const dateStr = getLocalYYYYMMDD(day);
                  const isDayToday = dateStr === todayStr;

                  return (
                    <div 
                      key={dayIdx} 
                      className="glass-panel weekly-planner-card"
                      style={{
                        borderColor: isDayToday ? 'var(--border-focus)' : undefined,
                        background: isDayToday ? 'var(--bg-today-active)' : undefined
                      }}
                    >
                      <div style={styles.weeklyCardHeader}>
                        <span style={{
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          color: isDayToday ? '#60a5fa' : 'var(--text-secondary)'
                        }}>
                          {day.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <span style={{
                          fontSize: '1.25rem',
                          fontWeight: 700,
                          color: isDayToday ? '#60a5fa' : 'var(--text-primary)'
                        }}>
                          {day.getDate()}
                        </span>
                      </div>

                      <div className="weekly-planner-habit-list">
                        {habits.filter(h => isHabitActiveOnDate(h, dateStr)).map((habit) => {
                          const dayStamps = habit.stamps[dateStr] || Array(habit.frequency).fill(false);

                          return (
                            <div key={habit.id} className={`weekly-planner-habit-item habit-color-${habit.color}`}>
                              <div 
                                className="weekly-planner-habit-header" 
                                style={{ color: 'var(--text-primary)', fontWeight: 500 }}
                                title={habit.name}
                              >
                                {habit.name}
                              </div>

                              <div className="weekly-planner-pads">
                                {Array.from({ length: habit.frequency }).map((_, idx) => {
                                  const isStamped = !!dayStamps[idx];
                                  const stampId = `weekly-stamp-${habit.id}-${dateStr}-${idx}`;
                                  const rotation = (habit.id.charCodeAt(0) + idx * 7 + day.getDate()) % 22 - 11;

                                  return (
                                    <div
                                      key={idx}
                                      id={stampId}
                                      className={`stamp-pad ${isStamped ? 'stamped' : ''}`}
                                      style={{
                                        '--stamp-rotation': `${rotation}deg`,
                                        width: '28px',
                                        height: '28px',
                                        borderRadius: '8px'
                                      } as React.CSSProperties}
                                      onClick={() => handleStampClick(habit.id, dateStr, idx, isStamped, 'weekly')}
                                    >
                                      <div className="stamp-inner">
                                        <svg viewBox="0 0 24 24" className="stamp-svg" style={{ width: '80%', height: '80%' }}>
                                          {getStampIconSVG(habit.stampIcon)}
                                        </svg>
                                        <div id={`ripple-${stampId}`} className="stamp-ripple" />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: Global Monthly Calendar View (without habit names, displaying HSL symbols) */}
          {activeTab === 'monthly' && (
            <div style={styles.calendarContainer}>
              <div style={styles.calendarHeader}>
                <div style={styles.navGroup}>
                  <button onClick={() => navigateMonth(-1)} style={styles.navBtn} title="Previous Month">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="15 18 9 12 15 6"></polyline>
                    </svg>
                  </button>
                  <button onClick={() => setMonthlyAnchor(new Date())} style={styles.todayBtn}>
                    This Month
                  </button>
                  <button onClick={() => navigateMonth(1)} style={styles.navBtn} title="Next Month">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </button>
                </div>
                <span style={styles.rangeText}>
                  {monthlyAnchor.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                </span>
              </div>

              <div className="glass-panel" style={styles.gridCard}>
                <div style={styles.dayLabelsRow}>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((lbl, idx) => (
                    <div key={idx} style={styles.dayLabelCell}>{lbl}</div>
                  ))}
                </div>

                <div style={styles.monthlyGlobalGrid}>
                  {getCalendarDays(monthlyAnchor).map((cell, idx) => {
                    const dateStr = getLocalYYYYMMDD(cell.date);
                    const isCellToday = dateStr === todayStr;

                    const activeHabitsOnDay = habits.filter(h => isHabitActiveOnDate(h, dateStr));
                    const isPerfectDay = activeHabitsOnDay.length > 0 && activeHabitsOnDay.every(h => {
                      const dayStamps = h.stamps[dateStr] || [];
                      return dayStamps.filter(Boolean).length === h.frequency;
                    });

                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedDate({ date: cell.date, dateStr })}
                        style={{
                          ...styles.monthlyGlobalCell,
                          position: 'relative',
                          opacity: cell.isCurrentMonth ? 1 : 0.3,
                          borderColor: isCellToday ? 'var(--border-focus)' : 'var(--border-color)',
                          background: isCellToday ? 'var(--bg-today-cell-active)' : 'transparent',
                        }}
                      >
                        {isPerfectDay && (
                          <div style={styles.perfectDayRibbon} title="Perfect Day! All active habits completed.">
                            <svg viewBox="0 0 24 24" width="9" height="9" fill="#ffffff" style={{ transform: 'rotate(15deg)', marginRight: '1px', marginTop: '1px' }}>
                              <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                            </svg>
                          </div>
                        )}
                        <div style={styles.monthlyCellNumHeader}>
                          <span style={{
                            color: isCellToday ? '#60a5fa' : 'var(--text-primary)',
                            fontWeight: isCellToday ? 700 : 500,
                            fontSize: '0.85rem'
                          }}>
                            {cell.date.getDate()}
                          </span>
                        </div>

                        {/* List/wrap of selected stamp symbols inline wrapping flow */}
                        <div style={styles.monthlyGlobalCellStampsWrapper}>
                          {habits.filter(h => isHabitActiveOnDate(h, dateStr)).flatMap((habit) => {
                            const dayStamps = habit.stamps[dateStr] || Array(habit.frequency).fill(false);
                            return Array.from({ length: habit.frequency }).map((_, dotIdx) => {
                              const isStamped = !!dayStamps[dotIdx];
                              const stampId = `monthly-stamp-${habit.id}-${dateStr}-${dotIdx}`;
                              const rotation = (habit.id.charCodeAt(0) + dotIdx * 13 + cell.date.getDate()) % 20 - 10;
                              return (
                                <div
                                  key={`${habit.id}-${dotIdx}`}
                                  id={stampId}
                                  className={`stamp-pad ${isStamped ? 'stamped' : ''} habit-color-${habit.color}`}
                                  style={{
                                    '--stamp-rotation': `${rotation}deg`,
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '5px',
                                    borderWidth: '1px',
                                    margin: '1px'
                                  } as React.CSSProperties}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setGlobalTooltip(null);
                                    handleStampClick(habit.id, dateStr, dotIdx, isStamped, 'monthly');
                                  }}
                                  onMouseEnter={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setGlobalTooltip({
                                      text: habit.name,
                                      x: rect.left + window.scrollX + rect.width / 2,
                                      y: rect.top + window.scrollY - 8
                                    });
                                  }}
                                  onMouseLeave={() => setGlobalTooltip(null)}
                                >
                                  <div className="stamp-inner">
                                    <svg viewBox="0 0 24 24" className="stamp-svg" style={{ width: '75%', height: '75%' }}>
                                      {getStampIconSVG(habit.stampIcon)}
                                    </svg>
                                    <div id={`ripple-${stampId}`} className="stamp-ripple" />
                                  </div>
                                </div>
                              );
                            });
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Global Yearly Heatmap View (SPLIT by Habit) */}
          {activeTab === 'yearly' && (
            <div style={styles.yearlyTabContainer}>
              <h3 style={styles.sectionTitle}>Yearly Planner</h3>
              
              <div style={styles.yearlySplitList}>
                {habits.map((habit) => {
                  const habitStats = calculateHabitStats(habit);
                  
                  return (
                    <div 
                      key={habit.id} 
                      className={`glass-panel habit-color-${habit.color}`} 
                      style={{
                        ...styles.heatmapCard, 
                        borderLeft: '4px solid var(--theme-color)',
                        padding: '20px 24px'
                      }}
                    >
                      {/* Habit Header inside Yearly Split Card */}
                      <div style={styles.yearlyHabitHeader}>
                        <div style={styles.yearlyHabitTitleBlock}>
                          <span 
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '50%',
                              backgroundColor: 'var(--theme-color)',
                              boxShadow: '0 0 8px var(--theme-glow)'
                            }}
                          />
                          <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{habit.name}</h4>
                        </div>

                        <div style={styles.yearlyHabitStatsBlock}>
                          <span style={styles.yearlyStatBadge}>Streak: {habitStats.currentStreak}d</span>
                          <span style={styles.yearlyStatBadge}>Best: {habitStats.maxStreak}d</span>
                          <span style={styles.yearlyStatBadge}>Rate: {habitStats.completionRate}%</span>
                        </div>
                      </div>

                      {/* Map Matrix for this specific Habit */}
                      <div style={styles.heatmapWrapper}>
                        <div style={styles.heatmapContainer}>
                          
                          {/* Month Labels row */}
                          <div style={styles.monthLabelsContainer}>
                            {yearlyMonthLabels.map((lbl, idx) => (
                              <div 
                                key={idx} 
                                style={{
                                  ...styles.monthLabel,
                                  left: `${lbl.colIndex * 15 + 35}px`
                                }}
                              >
                                {lbl.text}
                              </div>
                            ))}
                          </div>

                          {/* Grid Core */}
                          <div style={styles.gridCore}>
                            <div style={styles.yAxisLabels}>
                              <div style={styles.yAxisLabel}>Mon</div>
                              <div style={styles.yAxisLabel}>Wed</div>
                              <div style={styles.yAxisLabel}>Fri</div>
                            </div>

                            <div style={styles.columnsContainer}>
                              {yearlyWeeks.map((week, colIdx) => (
                                <div key={colIdx} style={styles.column}>
                                  {week.map((day, rowIdx) => {
                                    if (!day || day > today) {
                                      return <div key={rowIdx} style={styles.emptyCell} />;
                                    }

                                    const dateStr = getLocalYYYYMMDD(day);
                                    const active = isHabitActiveOnDate(habit, dateStr);
                                    const dayStamps = habit.stamps[dateStr] || [];
                                    const completedCount = dayStamps.filter(Boolean).length;
                                    
                                    const completionRate = completedCount / habit.frequency;
                                    
                                    let cellOpacity = 0.05; // 0%
                                    if (completionRate > 0) {
                                      cellOpacity = 0.2 + completionRate * 0.8;
                                    }

                                    const isCellToday = dateStr === todayStr;

                                    return (
                                      <div
                                        key={rowIdx}
                                        onClick={active ? () => setSelectedDate({ date: day, dateStr }) : undefined}
                                        className="tooltip-trigger"
                                        style={{
                                          ...styles.cell,
                                          backgroundColor: !active ? 'rgba(0,0,0,0.05)' : (completedCount > 0 ? `var(--theme-color)` : 'rgba(255,255,255,0.03)'),
                                          opacity: !active ? 0.15 : (completedCount > 0 ? cellOpacity : undefined),
                                          border: isCellToday ? '1px solid var(--text-primary)' : (!active ? 'none' : '1px solid var(--border-color)'),
                                          cursor: active ? 'pointer' : 'default'
                                        }}
                                      >
                                        <div className="tooltip">
                                          <div style={{fontWeight: 600}}>{day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                                          {active ? (
                                            <div>Completed: {completedCount} / {habit.frequency} times</div>
                                          ) : (
                                            <div style={{color: 'var(--text-muted)'}}>Not scheduled</div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div style={styles.legendContainer}>
                            <span style={styles.legendText}>Less</span>
                            <div style={{...styles.legendCell, backgroundColor: 'rgba(255,255,255,0.03)'}} />
                            <div style={{...styles.legendCell, backgroundColor: 'var(--theme-color)', opacity: 0.3}} />
                            <div style={{...styles.legendCell, backgroundColor: 'var(--theme-color)', opacity: 0.6}} />
                            <div style={{...styles.legendCell, backgroundColor: 'var(--theme-color)', opacity: 1}} />
                            <span style={styles.legendText}>More</span>
                          </div>

                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      )}

      {/* Global Interactive Day Popover Inspector Modal (without note field inputs) */}
      {selectedDate && (
        <div className="global-popover-overlay" onClick={() => setSelectedDate(null)}>
          <div 
            className="glass-panel global-popover-card" 
            onClick={(e) => e.stopPropagation()}
          >
            <div style={styles.popoverHeader}>
              <h4 style={styles.popoverTitle}>
                {selectedDate.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </h4>
              <button onClick={() => setSelectedDate(null)} style={styles.popoverClose}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>            <div className="global-popover-list">
              {habits.map((habit) => {
                const dayStamps = habit.stamps[selectedDate.dateStr] || Array(habit.frequency).fill(false);
                const stats = calculateHabitStats(habit);
                const isActive = isHabitActiveOnDate(habit, selectedDate.dateStr);

                return (
                  <div 
                    key={habit.id} 
                    className={`global-popover-item habit-color-${habit.color}`}
                    style={!isActive ? { opacity: 0.5 } : undefined}
                  >
                    <div className="global-popover-item-header">
                      <div>
                        <span 
                          className="global-popover-item-title" 
                          style={{ 
                            color: !isActive ? 'var(--text-muted)' : 'var(--theme-color)',
                            textDecoration: !isActive ? 'line-through' : undefined 
                          }}
                        >
                          {habit.name}
                        </span>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          Goal: {habit.frequency} times a day
                        </div>
                      </div>
                      
                      {!isActive ? (
                        <div className="badge" style={{ padding: '2px 6px', fontSize: '0.7rem', color: 'var(--text-muted)', border: '1px solid var(--border-color)', background: 'rgba(255, 255, 255, 0.05)' }}>
                          Not scheduled
                        </div>
                      ) : stats.currentStreak > 0 && (
                        <div className="badge badge-streak" style={{ padding: '2px 8px', fontSize: '0.7rem' }}>
                          <svg viewBox="0 0 24 24" width="10" height="10">
                            <path d="M13.5 2C13.5 2 12 4.5 10.5 6c-1.5 1.5-2.5 3.5-2.5 5.5C8 16 11.5 19.5 16 19.5c4.5 0 7.5-3.5 7.5-7.5 0-3-1.5-5.5-3.5-7-1.5 1.5-2.5 3-2.5 5.5 0 2-1 3.5-3 3.5s-2-2-2-3c0-3.5 2.5-6.5 2.5-9z"/>
                          </svg>
                          <span>{stats.currentStreak}d</span>
                        </div>
                      )}
                    </div>

                    <div className="global-popover-item-pads">
                      {Array.from({ length: habit.frequency }).map((_, idx) => {
                        const isStamped = !!dayStamps[idx];
                        const stampId = `popover-stamp-${habit.id}-${selectedDate.dateStr}-${idx}`;
                        const rotation = (habit.id.charCodeAt(0) + idx * 11 + selectedDate.date.getDate()) % 20 - 10;

                        return (
                          <div
                            key={idx}
                            id={stampId}
                            className={`stamp-pad ${isStamped ? 'stamped' : ''}`}
                            style={{
                              '--stamp-rotation': `${rotation}deg`,
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              opacity: isActive ? undefined : 0.05,
                              cursor: isActive ? 'pointer' : 'default',
                              pointerEvents: isActive ? 'auto' : 'none'
                            } as React.CSSProperties}
                            onClick={isActive ? () => handleStampClick(habit.id, selectedDate.dateStr, idx, isStamped, 'popover') : undefined}
                          >
                            <div className="stamp-inner">
                              <svg viewBox="0 0 24 24" className="stamp-svg" style={{ width: '70%', height: '70%' }}>
                                {getStampIconSVG(habit.stampIcon)}
                              </svg>
                              <div id={`ripple-${stampId}`} className="stamp-ripple" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {globalTooltip && (
        <div
          className="global-hover-tooltip"
          style={{
            left: `${globalTooltip.x}px`,
            top: `${globalTooltip.y}px`,
          }}
        >
          {globalTooltip.text}
        </div>
      )}

    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
    maxWidth: '1200px',
    width: '100%',
    margin: '0 auto'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap'
  },
  title: {
    fontSize: '2rem',
    fontWeight: 700,
    background: 'var(--title-gradient)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    letterSpacing: '-0.02em'
  },
  subtitle: {
    fontSize: '1rem',
    color: 'var(--text-secondary)',
    marginTop: '4px'
  },
  perfectBadge: {
    padding: '8px 16px',
    fontSize: '0.95rem',
    gap: '8px',
    boxShadow: '0 4px 15px rgba(249, 115, 22, 0.15)'
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px'
  },
  statCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden'
  },
  statLabel: {
    fontSize: '0.85rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em'
  },
  statVal: {
    fontSize: '2.25rem',
    fontWeight: 700,
    marginTop: '8px',
    display: 'flex',
    alignItems: 'baseline'
  },
  statMuted: {
    color: 'var(--text-muted)',
    fontSize: '1.25rem',
    fontWeight: 500
  },
  statLabelSub: {
    fontSize: '1rem',
    color: 'var(--text-secondary)',
    fontWeight: 500,
    marginLeft: '4px'
  },
  statSubText: {
    fontSize: '0.82rem',
    color: 'var(--text-secondary)',
    marginTop: '6px'
  },
  progressBarBg: {
    height: '6px',
    background: 'var(--progress-bg)',
    borderRadius: '3px',
    marginTop: '12px',
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #10b981 0%, #059669 100%)',
    borderRadius: '3px',
    transition: 'width 0.3s ease'
  },
  todayProgressContainer: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  todayProgressTitle: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  todayProgressRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px'
  },
  todayProgressCard: {
    padding: '10px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    borderRadius: '10px',
    border: '1.5px solid transparent',
    background: 'var(--bg-today-progress-card)'
  },
  todayProgressHabitName: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--text-primary)',
    cursor: 'pointer'
  },
  todayProgressStampsBar: {
    display: 'flex',
    gap: '4px'
  },
  tabsRow: {
    marginTop: '8px'
  },
  tabContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  sectionTitle: {
    fontSize: '1.25rem',
    fontWeight: 600
  },
  todayGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '20px'
  },
  todayCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  todayCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '12px',
    cursor: 'pointer'
  },
  habitTitle: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--text-primary)',
    lineHeight: '1.2'
  },
  habitDesc: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    marginTop: '4px',
    lineHeight: '1.3'
  },
  calendarHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px'
  },
  navGroup: {
    display: 'flex',
    alignItems: 'center',
    background: 'var(--tabs-bg)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '4px'
  },
  navBtn: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-secondary)'
  },
  todayBtn: {
    padding: '0 12px',
    fontSize: '0.85rem',
    fontWeight: 500,
    color: 'var(--text-primary)'
  },
  rangeText: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  weeklyCardHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '8px',
    gap: '2px'
  },
  calendarContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  gridCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  dayLabelsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    textAlign: 'center',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '8px'
  },
  dayLabelCell: {
    fontSize: '0.8rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em'
  },
  monthlyGlobalGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gridAutoRows: 'minmax(110px, 1fr)',
    gap: '4px'
  },
  monthlyGlobalCell: {
    padding: '8px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderRadius: '8px',
    cursor: 'pointer',
    minHeight: '110px',
    display: 'flex',
    flexDirection: 'column',
    transition: 'all 0.15s ease'
  },
  monthlyCellNumHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px'
  },
  monthlyGlobalCellStampsWrapper: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: '3px',
    width: '100%',
    marginTop: '4px',
    overflowY: 'auto',
    maxHeight: '62px'
  },
  monthlyGlobalCellStampsRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: '3px',
    padding: '2px 4px',
    borderRadius: '4px',
    background: 'rgba(255, 255, 255, 0.02)'
  },
  yearlyTabContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  yearlySplitList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  yearlyHabitHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '12px',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '10px'
  },
  yearlyHabitTitleBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  yearlyHabitStatsBlock: {
    display: 'flex',
    gap: '8px'
  },
  yearlyStatBadge: {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: '6px',
    padding: '3px 8px',
    fontSize: '0.75rem',
    fontWeight: 500,
    color: 'var(--text-secondary)'
  },
  heatmapCard: {
    padding: '24px'
  },
  heatmapWrapper: {
    width: '100%',
    overflowX: 'auto'
  },
  heatmapContainer: {
    minWidth: '830px',
    position: 'relative',
    paddingTop: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  monthLabelsContainer: {
    position: 'relative',
    height: '18px',
    width: '100%'
  },
  monthLabel: {
    position: 'absolute',
    fontSize: '0.75rem',
    fontWeight: 500,
    color: 'var(--text-muted)'
  },
  gridCore: {
    display: 'flex',
    gap: '8px'
  },
  yAxisLabels: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '2px 0',
    height: '82px',
    width: '28px',
    fontSize: '0.7rem',
    fontWeight: 500,
    color: 'var(--text-muted)'
  },
  yAxisLabel: {
    height: '10px',
    display: 'flex',
    alignItems: 'center'
  },
  columnsContainer: {
    display: 'flex',
    gap: '3px'
  },
  column: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px'
  },
  cell: {
    width: '10px',
    height: '10px',
    borderRadius: '2px',
    transition: 'all 0.1s ease'
  },
  emptyCell: {
    width: '10px',
    height: '10px',
    backgroundColor: 'transparent'
  },
  legendContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    alignSelf: 'flex-end',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '8px'
  },
  legendText: {
    margin: '0 4px'
  },
  legendCell: {
    width: '10px',
    height: '10px',
    borderRadius: '2px'
  },
  popoverHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '12px'
  },
  popoverTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  popoverClose: {
    color: 'var(--text-muted)',
    padding: '4px',
    borderRadius: '6px'
  },
  emptyContainer: {
    padding: '48px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    color: 'var(--text-secondary)'
  },
  perfectDayRibbon: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '26px',
    height: '26px',
    background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
    clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    padding: '2px',
    color: '#ffffff',
    zIndex: 5
  }
};
