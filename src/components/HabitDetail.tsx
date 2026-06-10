import React, { useState } from 'react';
import type { Habit } from '../utils/storage';
import { calculateHabitStats } from '../utils/streaks';
import { WeeklyView } from './WeeklyView';
import { MonthlyView } from './MonthlyView';
import { YearlyView } from './YearlyView';

interface HabitDetailProps {
  habit: Habit;
  onToggleStamp: (habitId: string, dateStr: string, stampIndex: number) => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (id: string) => void;
}

type ViewMode = 'weekly' | 'monthly' | 'yearly';

export const HabitDetail: React.FC<HabitDetailProps> = ({
  habit,
  onToggleStamp,
  onEditHabit,
  onDeleteHabit
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('weekly');

  const stats = calculateHabitStats(habit);

  return (
    <div style={styles.container} className={`habit-color-${habit.color}`}>
      {/* Detail Header */}
      <header style={styles.header}>
        <div style={styles.titleSection}>
          <div style={styles.titleRow}>
            <span 
              style={{
                ...styles.colorIndicator,
                backgroundColor: 'var(--theme-color)',
                boxShadow: '0 0 12px var(--theme-glow)'
              }} 
            />
            <h2 style={styles.title}>{habit.name}</h2>
          </div>
          {habit.description && <p style={styles.description}>{habit.description}</p>}
        </div>

        <div style={styles.actions}>
          <button onClick={() => onEditHabit(habit)} style={styles.editBtn}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight: '6px'}}>
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            Edit
          </button>
          <button onClick={() => onDeleteHabit(habit.id)} style={styles.deleteBtn}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight: '6px'}}>
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            Delete
          </button>
        </div>
      </header>

      {/* Stats Widgets */}
      <section style={styles.statsRow}>
        <div className="glass-panel" style={styles.statCard}>
          <span style={styles.statLabel}>Current Streak</span>
          <div style={styles.streakValRow}>
            <span style={styles.statVal}>{stats.currentStreak}</span>
            <span style={styles.statUnit}>days</span>
            {stats.currentStreak > 0 && (
              <svg viewBox="0 0 24 24" width="28" height="28" style={styles.flameIcon}>
                <path d="M13.5 2C13.5 2 12 4.5 10.5 6c-1.5 1.5-2.5 3.5-2.5 5.5C8 16 11.5 19.5 16 19.5c4.5 0 7.5-3.5 7.5-7.5 0-3-1.5-5.5-3.5-7-1.5 1.5-2.5 3-2.5 5.5 0 2-1 3.5-3 3.5s-2-2-2-3c0-3.5 2.5-6.5 2.5-9z"/>
              </svg>
            )}
          </div>
        </div>

        <div className="glass-panel" style={styles.statCard}>
          <span style={styles.statLabel}>Longest Streak</span>
          <div style={styles.streakValRow}>
            <span style={styles.statVal}>{stats.maxStreak}</span>
            <span style={styles.statUnit}>days</span>
          </div>
        </div>

        <div className="glass-panel" style={styles.statCard}>
          <span style={styles.statLabel}>Completion Rate</span>
          <div style={styles.streakValRow}>
            <span style={styles.statVal}>{stats.completionRate}</span>
            <span style={styles.statUnit}>%</span>
          </div>
        </div>
      </section>

      {/* View Switcher Tabs */}
      <div className="view-tabs" style={styles.tabsRow}>
        <button
          onClick={() => setViewMode('weekly')}
          className={`tab-btn ${viewMode === 'weekly' ? 'active' : ''}`}
        >
          Weekly View
        </button>
        <button
          onClick={() => setViewMode('monthly')}
          className={`tab-btn ${viewMode === 'monthly' ? 'active' : ''}`}
        >
          Monthly View
        </button>
        <button
          onClick={() => setViewMode('yearly')}
          className={`tab-btn ${viewMode === 'yearly' ? 'active' : ''}`}
        >
          Yearly View
        </button>
      </div>

      {/* Selected View Rendering */}
      <main style={styles.viewContent}>
        {viewMode === 'weekly' && (
          <WeeklyView 
            habit={habit} 
            onToggleStamp={onToggleStamp} 
          />
        )}
        {viewMode === 'monthly' && (
          <MonthlyView 
            habit={habit} 
            onToggleStamp={onToggleStamp} 
          />
        )}
        {viewMode === 'yearly' && (
          <YearlyView 
            habit={habit} 
            onToggleStamp={onToggleStamp} 
          />
        )}
      </main>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    maxWidth: '1200px',
    width: '100%',
    margin: '0 auto'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '20px',
    flexWrap: 'wrap'
  },
  titleSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px'
  },
  colorIndicator: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    flexShrink: 0
  },
  title: {
    fontSize: '2rem',
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '-0.02em',
    lineHeight: '1.2'
  },
  description: {
    fontSize: '1rem',
    color: 'var(--text-secondary)'
  },
  actions: {
    display: 'flex',
    gap: '10px'
  },
  editBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '8px 14px',
    borderRadius: '8px',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    fontSize: '0.88rem',
    fontWeight: 500,
    color: 'var(--text-primary)'
  },
  deleteBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '8px 14px',
    borderRadius: '8px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    fontSize: '0.88rem',
    fontWeight: 500,
    color: '#ef4444'
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px'
  },
  statCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center'
  },
  statLabel: {
    fontSize: '0.8rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em'
  },
  streakValRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    marginTop: '6px',
    position: 'relative'
  },
  statVal: {
    fontSize: '2rem',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  statUnit: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    fontWeight: 500
  },
  flameIcon: {
    position: 'absolute',
    right: '0',
    top: '-4px',
    fill: '#f97316',
    animation: 'streak-flame 1.5s ease-in-out infinite',
  },
  tabsRow: {
    marginTop: '8px'
  },
  viewContent: {
    marginTop: '8px'
  }
};
