import React, { useState } from 'react';
import type { Habit } from '../utils/storage';
import { getLocalYYYYMMDD, calculateHabitStats } from '../utils/streaks';
import { playStampSound } from '../utils/audio';
import { ICONS } from './HabitModal';

interface YearlyViewProps {
  habit: Habit;
  onToggleStamp: (habitId: string, dateStr: string, stampIndex: number) => void;
}

export const YearlyView: React.FC<YearlyViewProps> = ({
  habit,
  onToggleStamp
}) => {
  const [selectedDay, setSelectedDay] = useState<{ date: Date; dateStr: string } | null>(null);
  
  const today = new Date();

  // Generate trailing 365 days ending today, padded to start on a Sunday
  const getYearlyGrid = () => {
    const gridDays: Array<Date | null> = [];
    const oneDayMs = 24 * 60 * 60 * 1000;
    
    // We want to show a full grid of 53 weeks. 53 weeks * 7 days = 371 cells.
    // Let's find today's day of week (0-6)
    const todayDayOfWeek = today.getDay();
    
    // Today is in the last slot of the last column.
    // So we need 371 cells total, where the last cell is today.
    // Let's calculate the start date
    const totalCells = 371; // 53 weeks
    const startDate = new Date(today.getTime() - (totalCells - 1 - todayDayOfWeek) * oneDayMs);
    
    // Walk from startDate to today
    const walkDate = new Date(startDate);
    
    // Adjust start date to align the first Sunday.
    // We want the columns to start on Sunday. So the first row (index 0) of every column is Sunday.
    // Walk back to the Sunday of that week
    const startDay = walkDate.getDay();
    if (startDay !== 0) {
      walkDate.setDate(walkDate.getDate() - startDay);
    }

    const endDate = new Date(today);
    
    while (walkDate <= endDate) {
      gridDays.push(new Date(walkDate));
      walkDate.setDate(walkDate.getDate() + 1);
    }
    
    // Group into 53 weeks
    const weeks: Array<Array<Date | null>> = [];
    for (let i = 0; i < gridDays.length; i += 7) {
      weeks.push(gridDays.slice(i, i + 7));
    }
    
    return weeks;
  };

  const weeks = getYearlyGrid();

  // Find month labels and their column index positions
  const getMonthLabels = () => {
    const labels: Array<{ text: string; colIndex: number }> = [];
    let lastMonth = -1;
    
    weeks.forEach((week, colIdx) => {
      // Find the first non-null day in this week
      const firstDay = week.find(d => d !== null);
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

    // Clean up adjacent month labels to avoid overlaps on small screens
    const filteredLabels: typeof labels = [];
    labels.forEach((lbl, idx) => {
      if (idx === 0 || lbl.colIndex - filteredLabels[filteredLabels.length - 1].colIndex > 2) {
        filteredLabels.push(lbl);
      }
    });

    return filteredLabels;
  };

  const monthLabels = getMonthLabels();

  const handleCellClick = (date: Date) => {
    const dateStr = getLocalYYYYMMDD(date);
    setSelectedDay({ date, dateStr });
  };

  const handleStampClick = (dateStr: string, idx: number, isCurrentlyStamped: boolean) => {
    playStampSound(!isCurrentlyStamped);
    onToggleStamp(habit.id, dateStr, idx);

    // Apply ripple
    const elementId = `popover-stamp-${habit.id}-${dateStr}-${idx}`;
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

  const stats = calculateHabitStats(habit);

  return (
    <div style={styles.container} className={`habit-color-${habit.color}`}>
      {/* Overview stats */}
      <div style={styles.summaryRow}>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Total Stamps</span>
          <span style={styles.summaryVal}>{stats.totalStamps}</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Completion %</span>
          <span style={styles.summaryVal}>{stats.completionRate}%</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Best Streak</span>
          <span style={styles.summaryVal}>{stats.maxStreak} days</span>
        </div>
      </div>

      {/* Heatmap Grid Wrapper */}
      <div className="glass-panel" style={styles.heatmapCard}>
        <div style={styles.heatmapWrapper}>
          <div style={styles.heatmapContainer}>
            
            {/* Month Labels row */}
            <div style={styles.monthLabelsContainer}>
              {monthLabels.map((lbl, idx) => (
                <div 
                  key={idx} 
                  style={{
                    ...styles.monthLabel,
                    left: `${lbl.colIndex * 15 + 35}px` // 15px is colWidth + gap, 35px is y-axis labels spacer
                  }}
                >
                  {lbl.text}
                </div>
              ))}
            </div>

            {/* Grid Core */}
            <div style={styles.gridCore}>
              {/* Day of Week Labels (Y-Axis) */}
              <div style={styles.yAxisLabels}>
                <div style={styles.yAxisLabel}>Mon</div>
                <div style={styles.yAxisLabel}>Wed</div>
                <div style={styles.yAxisLabel}>Fri</div>
              </div>

              {/* Columns container */}
              <div style={styles.columnsContainer}>
                {weeks.map((week, colIdx) => (
                  <div key={colIdx} style={styles.column}>
                    {week.map((day, rowIdx) => {
                      if (!day || day > today) {
                        return <div key={rowIdx} style={styles.emptyCell} />;
                      }

                      const dateStr = getLocalYYYYMMDD(day);
                      const dayStamps = habit.stamps[dateStr] || [];
                      const completedCount = dayStamps.filter(Boolean).length;
                      
                      // Calculate opacity based on completion proportion
                      let cellOpacity = 0.05; // 0 stamps
                      if (completedCount > 0) {
                        cellOpacity = 0.2 + (completedCount / habit.frequency) * 0.8;
                      }

                      const isTodayVal = dateStr === getLocalYYYYMMDD(today);
                      const isActive = !habit.limitedPeriod || 
                        (!!habit.startDate && !!habit.endDate && dateStr >= habit.startDate && dateStr <= habit.endDate);

                      return (
                        <div
                          key={rowIdx}
                          onClick={isActive ? () => handleCellClick(day) : undefined}
                          className="tooltip-trigger"
                          style={{
                            ...styles.cell,
                            backgroundColor: !isActive ? 'rgba(0,0,0,0.05)' : (completedCount > 0 ? `var(--theme-color)` : 'rgba(255,255,255,0.03)'),
                            opacity: !isActive ? undefined : (completedCount > 0 ? cellOpacity : undefined),
                            border: !isActive ? 'none' : (isTodayVal ? '1px solid var(--text-primary)' : '1px solid var(--border-color)'),
                            cursor: isActive ? 'pointer' : 'default'
                          }}
                        >
                          {/* Tooltip */}
                          <div className="tooltip">
                            <div style={{fontWeight: 600}}>{day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                            {!isActive ? (
                              <div>Not scheduled</div>
                            ) : (
                              <div>Completed: {completedCount}/{habit.frequency}</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Heatmap Legend */}
            <div style={styles.legendContainer}>
              <span style={styles.legendText}>Less</span>
              <div style={{...styles.legendCell, backgroundColor: 'rgba(255,255,255,0.03)'}} />
              <div style={{...styles.legendCell, backgroundColor: 'var(--theme-color)', opacity: 0.35}} />
              <div style={{...styles.legendCell, backgroundColor: 'var(--theme-color)', opacity: 0.65}} />
              <div style={{...styles.legendCell, backgroundColor: 'var(--theme-color)', opacity: 1}} />
              <span style={styles.legendText}>More</span>
            </div>

          </div>
        </div>
      </div>

      {/* Popover Modal for Cell Detail Editing */}
      {selectedDay && (
        <div style={styles.popoverOverlay} onClick={() => setSelectedDay(null)}>
          <div 
            className="glass-panel" 
            style={styles.popover} 
            onClick={(e) => e.stopPropagation()}
          >
            <div style={styles.popoverHeader}>
              <h4 style={styles.popoverTitle}>
                {selectedDay.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </h4>
              <button onClick={() => setSelectedDay(null)} style={styles.popoverClose}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <div style={styles.popoverBody}>
              <div style={styles.popoverStampsLabel}>Stamps Completion</div>
              
              <div style={styles.popoverPadsRow}>
                {Array.from({ length: habit.frequency }).map((_, idx) => {
                  const dayStamps = habit.stamps[selectedDay.dateStr] || Array(habit.frequency).fill(false);
                  const isStamped = !!dayStamps[idx];
                  const stampId = `popover-stamp-${habit.id}-${selectedDay.dateStr}-${idx}`;
                  const rotation = (habit.id.charCodeAt(0) + idx * 11) % 20 - 10;

                  return (
                    <div
                      key={idx}
                      id={stampId}
                      className={`stamp-pad ${isStamped ? 'stamped' : ''}`}
                      style={{
                        '--stamp-rotation': `${rotation}deg`,
                        flex: 1,
                        height: '52px'
                      } as React.CSSProperties}
                      onClick={() => handleStampClick(selectedDay.dateStr, idx, isStamped)}
                    >
                      <div className="stamp-inner">
                        <svg viewBox="0 0 24 24" className="stamp-svg" style={{width: '60%', height: '60%'}}>
                          {getStampIconSVG(habit.stampIcon)}
                        </svg>
                        <div id={`ripple-${stampId}`} className="stamp-ripple" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    width: '100%'
  },
  summaryRow: {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap'
  },
  summaryItem: {
    flex: '1 1 180px',
    background: 'rgba(255,255,255,0.02)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  summaryLabel: {
    fontSize: '0.8rem',
    fontWeight: 500,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  summaryVal: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  heatmapCard: {
    padding: '24px'
  },
  heatmapWrapper: {
    width: '100%',
    overflowX: 'auto',
  },
  heatmapContainer: {
    minWidth: '830px',
    position: 'relative',
    paddingTop: '24px', // Space for month labels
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
    height: '82px', // Matches columns height
    width: '28px',
    fontSize: '0.7rem',
    fontWeight: 500,
    color: 'var(--text-muted)',
    lineHeight: '1.2'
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
  popoverOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.4)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 500
  },
  popover: {
    width: '90%',
    maxWidth: '360px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  popoverHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  popoverTitle: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  popoverClose: {
    color: 'var(--text-muted)',
    padding: '2px',
    borderRadius: '4px'
  },
  popoverBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  popoverStampsLabel: {
    fontSize: '0.8rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em'
  },
  popoverPadsRow: {
    display: 'flex',
    gap: '10px'
  },
  popoverNoteField: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  popoverNoteLabel: {
    fontSize: '0.8rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em'
  },
  popoverNoteInput: {
    width: '100%',
    fontSize: '0.85rem',
    padding: '8px 12px'
  }
};
