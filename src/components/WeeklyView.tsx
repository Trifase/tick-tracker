import React, { useState } from 'react';
import type { Habit } from '../utils/storage';
import { getLocalYYYYMMDD, isFullyCompleted } from '../utils/streaks';
import { playStampSound } from '../utils/audio';
import { ICONS } from './HabitModal';

interface WeeklyViewProps {
  habit: Habit;
  onToggleStamp: (habitId: string, dateStr: string, stampIndex: number) => void;
}

export const WeeklyView: React.FC<WeeklyViewProps> = ({
  habit,
  onToggleStamp
}) => {
  // Store the anchor date of the current displayed week (defaults to today)
  const [anchorDate, setAnchorDate] = useState(new Date());

  // Get start of the week (Monday)
  const getStartOfWeek = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const startOfWeek = getStartOfWeek(anchorDate);

  // Generate 7 days of the week starting from Monday
  const weekDays: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    weekDays.push(d);
  }

  const navigateWeek = (weeksOffset: number) => {
    const newDate = new Date(anchorDate);
    newDate.setDate(anchorDate.getDate() + weeksOffset * 7);
    setAnchorDate(newDate);
  };

  const jumpToToday = () => {
    setAnchorDate(new Date());
  };

  const handleStampClick = (dateStr: string, idx: number, isCurrentlyStamped: boolean) => {
    playStampSound(!isCurrentlyStamped);
    onToggleStamp(habit.id, dateStr, idx);

    const elementId = `stamp-${habit.id}-${dateStr}-${idx}`;
    const ripple = document.getElementById(`ripple-${elementId}`);
    if (ripple) {
      ripple.classList.remove('active');
      void ripple.offsetWidth;
      ripple.classList.add('active');
    }
  };

  const getStampIconSVG = (key: string) => {
    const found = ICONS.find(ico => ico.key === key);
    return found ? found.svg : ICONS[0].svg;
  };

  const getWeekRangeString = () => {
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    const formatOption: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    
    if (startOfWeek.getFullYear() !== endOfWeek.getFullYear()) {
      return `${startOfWeek.toLocaleDateString('en-US', formatOption)}, ${startOfWeek.getFullYear()} – ${endOfWeek.toLocaleDateString('en-US', formatOption)}, ${endOfWeek.getFullYear()}`;
    }
    return `${startOfWeek.toLocaleDateString('en-US', formatOption)} – ${endOfWeek.toLocaleDateString('en-US', formatOption)}, ${startOfWeek.getFullYear()}`;
  };

  const todayStr = getLocalYYYYMMDD(new Date());

  return (
    <div style={styles.container} className={`habit-color-${habit.color}`}>
      {/* Calendar Week Selector */}
      <div style={styles.header}>
        <div style={styles.navGroup}>
          <button onClick={() => navigateWeek(-1)} style={styles.navBtn} title="Previous Week">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <button onClick={jumpToToday} style={styles.todayBtn}>
            This Week
          </button>
          <button onClick={() => navigateWeek(1)} style={styles.navBtn} title="Next Week">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </div>
        <span style={styles.rangeText}>{getWeekRangeString()}</span>
      </div>

      {/* Week Grid */}
      <div style={styles.weekGrid}>
        {weekDays.map((date, index) => {
          const dateStr = getLocalYYYYMMDD(date);
          const dayStamps = habit.stamps[dateStr] || Array(habit.frequency).fill(false);
          const isTodayVal = dateStr === todayStr;
          const isDone = isFullyCompleted(habit, dateStr);
          const isActive = !habit.limitedPeriod || 
            (!!habit.startDate && !!habit.endDate && dateStr >= habit.startDate && dateStr <= habit.endDate);

          return (
            <div 
              key={index} 
              className="glass-panel"
              style={{
                ...styles.dayCard,
                borderColor: isTodayVal ? 'var(--border-focus)' : undefined,
                boxShadow: isTodayVal ? '0 8px 20px rgba(0, 0, 0, 0.15)' : undefined,
                background: isTodayVal ? 'var(--bg-today-active)' : undefined,
                opacity: isActive ? undefined : 0.5
              }}
            >
              {/* Card Day Header */}
              <div style={styles.cardHeader}>
                <span style={{
                  ...styles.dayName,
                  color: isTodayVal ? 'var(--theme-color)' : 'var(--text-secondary)'
                }}>
                  {date.toLocaleDateString('en-US', { weekday: 'short' })}
                </span>
                <span style={{
                  ...styles.dayNum,
                  background: isTodayVal ? 'var(--theme-color)' : 'transparent',
                  color: isTodayVal ? '#000' : 'var(--text-primary)',
                  fontWeight: isTodayVal ? 700 : 500
                }}>
                  {date.getDate()}
                </span>
              </div>

              {/* Status Badge */}
              <div style={styles.statusRow}>
                {!isActive ? (
                  <span style={{ ...styles.statusText, color: 'var(--text-muted)' }}>Not scheduled</span>
                ) : isDone ? (
                  <span style={{...styles.statusText, color: 'var(--theme-color)'}}>Complete</span>
                ) : (
                  <span style={styles.statusText}>
                    {dayStamps.filter(Boolean).length} of {habit.frequency}
                  </span>
                )}
              </div>

              {/* Stamp pads for the day */}
              <div style={styles.padsContainer}>
                {Array.from({ length: habit.frequency }).map((_, idx) => {
                  const isStamped = !!dayStamps[idx];
                  const stampId = `stamp-${habit.id}-${dateStr}-${idx}`;
                  // Create slightly random offsets for realistic stamping angle
                  const rotation = (habit.id.charCodeAt(0) + idx * 9 + date.getDate()) % 22 - 11;

                  return (
                    <div
                      key={idx}
                      id={stampId}
                      className={`stamp-pad ${isStamped ? 'stamped' : ''}`}
                      style={{ 
                        '--stamp-rotation': `${rotation}deg`,
                        height: '60px',
                        width: '100%',
                        borderRadius: '10px',
                        opacity: isActive ? undefined : 0.05,
                        cursor: isActive ? 'pointer' : 'default',
                        pointerEvents: isActive ? 'auto' : 'none'
                      } as React.CSSProperties}
                      onClick={isActive ? () => handleStampClick(dateStr, idx, isStamped) : undefined}
                    >
                      <div className="stamp-inner">
                        <svg viewBox="0 0 24 24" className="stamp-svg" style={{width: '65%', height: '65%'}}>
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
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    width: '100%'
  },
  header: {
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
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  weekGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '12px',
    width: '100%'
  },
  dayCard: {
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    minWidth: '0' // flex children overflow fix
  },
  cardHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px'
  },
  dayName: {
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  dayNum: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1rem'
  },
  statusRow: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    fontWeight: 500
  },
  statusText: {
    display: 'inline-block'
  },
  padsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    width: '100%',
    alignItems: 'center'
  },
  noteWrapper: {
    width: '100%',
    marginTop: '4px'
  },
  noteInput: {
    width: '100%',
    fontSize: '0.75rem',
    padding: '6px 8px',
    background: 'rgba(0, 0, 0, 0.15)',
    border: '1px solid rgba(255, 255, 255, 0.03)',
    borderRadius: '6px',
    textAlign: 'center',
    color: 'var(--text-secondary)'
  }
};

// CSS media query style inject for weekly view on small screens
if (typeof window !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.innerText = `
    @media (max-width: 1024px) {
      div[style*="gridTemplateColumns: repeat(7, 1fr)"] {
        grid-template-columns: repeat(4, 1fr) !important;
      }
    }
    @media (max-width: 640px) {
      div[style*="gridTemplateColumns: repeat(7, 1fr)"] {
        grid-template-columns: repeat(2, 1fr) !important;
      }
    }
    @media (max-width: 400px) {
      div[style*="gridTemplateColumns: repeat(7, 1fr)"] {
        grid-template-columns: 1fr !important;
      }
    }
  `;
  document.head.appendChild(styleSheet);
}
