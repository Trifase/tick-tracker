import React, { useState } from 'react';
import type { Habit } from '../utils/storage';
import { getLocalYYYYMMDD } from '../utils/streaks';
import { playStampSound } from '../utils/audio';
import { ICONS } from './HabitModal';

interface MonthlyViewProps {
  habit: Habit;
  onToggleStamp: (habitId: string, dateStr: string, stampIndex: number) => void;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({
  habit,
  onToggleStamp
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const navigateMonth = (offset: number) => {
    const d = new Date(year, month + offset, 1);
    setCurrentDate(d);
  };

  const jumpToCurrentMonth = () => {
    setCurrentDate(new Date());
  };

  // Generate calendar days
  const getCalendarDays = () => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    
    const startDayOfWeek = firstDayOfMonth.getDay(); // 0 is Sunday, 1 is Monday...
    const adjStartDay = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
    const totalDays = lastDayOfMonth.getDate();
    
    const daysArray: Array<{ date: Date; isCurrentMonth: boolean }> = [];
    
    // Previous month's trailing days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = adjStartDay - 1; i >= 0; i--) {
      daysArray.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false
      });
    }
    
    // Current month's days
    for (let i = 1; i <= totalDays; i++) {
      daysArray.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }
    
    // Next month's leading days to complete the calendar grid (usually 42 cells)
    const remainingCells = 42 - daysArray.length;
    for (let i = 1; i <= remainingCells; i++) {
      daysArray.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }
    
    return daysArray;
  };

  const calendarDays = getCalendarDays();
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const todayStr = getLocalYYYYMMDD(new Date());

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

  const monthName = currentDate.toLocaleString('en-US', { month: 'long' });

  return (
    <div style={styles.container} className={`habit-color-${habit.color}`}>
      {/* Header Selector */}
      <div style={styles.header}>
        <div style={styles.navGroup}>
          <button onClick={() => navigateMonth(-1)} style={styles.navBtn} title="Previous Month">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <button onClick={jumpToCurrentMonth} style={styles.todayBtn}>
            This Month
          </button>
          <button onClick={() => navigateMonth(1)} style={styles.navBtn} title="Next Month">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </div>
        <span style={styles.rangeText}>{monthName} {year}</span>
      </div>

      {/* Grid Container */}
      <div className="glass-panel" style={styles.gridCard}>
        {/* Day Labels */}
        <div style={styles.dayLabelsRow}>
          {dayLabels.map((lbl, idx) => (
            <div key={idx} style={styles.dayLabelCell}>{lbl}</div>
          ))}
        </div>

        {/* Days Grid */}
        <div style={styles.calendarGrid}>
          {calendarDays.map((cell, idx) => {
            const dateStr = getLocalYYYYMMDD(cell.date);
            const dayStamps = habit.stamps[dateStr] || Array(habit.frequency).fill(false);
            const isTodayVal = dateStr === todayStr;
            
            const notesMap = (habit as any).notes || {};
            const noteText = notesMap[dateStr] || '';
            const isActive = !habit.limitedPeriod || 
              (!!habit.startDate && !!habit.endDate && dateStr >= habit.startDate && dateStr <= habit.endDate);

            return (
              <div
                key={idx}
                className="tooltip-trigger"
                style={{
                  ...styles.dayCell,
                  opacity: !isActive ? 0.15 : (cell.isCurrentMonth ? 1 : 0.35),
                  backgroundColor: isTodayVal ? 'var(--bg-today-cell-active)' : 'transparent',
                  border: isTodayVal ? '1px solid var(--border-focus)' : '1px solid var(--border-color)',
                  boxShadow: isTodayVal ? 'inset 0 0 10px rgba(255, 255, 255, 0.02)' : undefined
                }}
              >
                <div style={styles.cellHeader}>
                  <span style={{
                    ...styles.cellNum,
                    color: isTodayVal ? 'var(--theme-color)' : 'var(--text-primary)',
                    fontWeight: isTodayVal ? 700 : 500
                  }}>
                    {cell.date.getDate()}
                  </span>
                  
                  {noteText && (
                    <svg viewBox="0 0 24 24" width="10" height="10" fill="var(--text-muted)" style={styles.noteIndicator}>
                      <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/>
                    </svg>
                  )}
                </div>

                <div style={styles.cellStampsContainer}>
                  {Array.from({ length: habit.frequency }).map((_, stampIdx) => {
                    const isStamped = !!dayStamps[stampIdx];
                    const stampId = `stamp-${habit.id}-${dateStr}-${stampIdx}`;
                    const rotation = (habit.id.charCodeAt(0) + stampIdx * 17 + cell.date.getDate()) % 20 - 10;

                    return (
                      <div
                        key={stampIdx}
                        id={stampId}
                        className={`stamp-pad ${isStamped ? 'stamped' : ''}`}
                        style={{
                          '--stamp-rotation': `${rotation}deg`,
                          width: habit.frequency === 1 ? '24px' : habit.frequency === 2 ? '20px' : '16px',
                          height: habit.frequency === 1 ? '24px' : habit.frequency === 2 ? '20px' : '16px',
                          borderRadius: habit.frequency === 3 ? '4px' : '6px',
                          borderWidth: '1px',
                          cursor: isActive ? 'pointer' : 'default',
                          pointerEvents: isActive ? 'auto' : 'none'
                        } as React.CSSProperties}
                        onClick={isActive ? () => handleStampClick(dateStr, stampIdx, isStamped) : undefined}
                      >
                        <div className="stamp-inner">
                          <svg viewBox="0 0 24 24" className="stamp-svg" style={{width: '75%', height: '75%'}}>
                            {getStampIconSVG(habit.stampIcon)}
                          </svg>
                          <div id={`ripple-${stampId}`} className="stamp-ripple" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Hover Tooltip detailing status + logs */}
                <div className="tooltip">
                  <div style={{fontWeight: 600, marginBottom: '2px'}}>{cell.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                  {!isActive ? (
                    <div>Not scheduled</div>
                  ) : (
                    <>
                      <div>Completions: {dayStamps.filter(Boolean).length} / {habit.frequency}</div>
                      {noteText && <div style={{fontStyle: 'italic', marginTop: '4px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '4px', maxWidth: '200px', whiteSpace: 'normal', color: '#93c5fd'}}>Log: {noteText}</div>}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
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
    background: 'rgba(0, 0, 0, 0.2)',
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
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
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
  calendarGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gridAutoRows: 'minmax(80px, 1fr)',
    gap: '4px'
  },
  dayCell: {
    padding: '8px',
    borderRadius: '8px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '80px',
    transition: 'all 0.15s ease'
  },
  cellHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  cellNum: {
    fontSize: '0.9rem',
    fontWeight: 500
  },
  noteIndicator: {
    opacity: 0.8
  },
  cellStampsContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '4px',
    flexWrap: 'wrap',
    marginTop: '6px'
  }
};
