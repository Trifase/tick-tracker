import React, { useState } from 'react';
import type { Habit } from '../utils/storage';
import { calculateHabitStats } from '../utils/streaks';

interface SidebarProps {
  habits: Habit[];
  activeId: string;
  setActiveId: (id: string) => void;
  onAddHabit: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenBackup: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  habits,
  activeId,
  setActiveId,
  onAddHabit,
  theme,
  onToggleTheme,
  onOpenBackup
}) => {
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isHistoryCollapsed, setIsHistoryCollapsed] = useState(true);

  const toggleMobileMenu = () => setIsOpenMobile(!isOpenMobile);

  const getTodayStr = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = getTodayStr();
  const activeHabits = habits.filter(h => !h.limitedPeriod || !h.endDate || h.endDate >= todayStr);
  const completedHabits = habits.filter(h => !!h.limitedPeriod && !!h.endDate && h.endDate < todayStr);

  const handleSelect = (id: string) => {
    setActiveId(id);
    setIsOpenMobile(false);
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <button style={styles.mobileToggle} onClick={toggleMobileMenu}>
        {isOpenMobile ? (
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        )}
      </button>

      {/* Sidebar Overlay (Mobile only) */}
      {isOpenMobile && (
        <div style={styles.overlay} onClick={() => setIsOpenMobile(false)} />
      )}

      {/* Sidebar Panel */}
      <aside 
        className="glass-panel" 
        style={{
          ...styles.sidebar,
          transform: isOpenMobile ? 'translateX(0)' : undefined
        }}
      >
        <div style={styles.header}>
          <div style={styles.logoContainer}>
            <div style={styles.logoIcon}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <h1 style={styles.logoText}>Tick Tracker</h1>
          </div>
        </div>

        <nav style={styles.nav}>
          <button
            onClick={() => handleSelect('dashboard')}
            style={{
              ...styles.navItem,
              ...(activeId === 'dashboard' ? styles.navItemActive : {})
            }}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" style={styles.navIcon}>
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
            <span>Dashboard</span>
          </button>

          <div style={styles.separator} />

          <div style={styles.sectionHeader}>
            <span>My Habits</span>
            <span style={styles.countBadge}>{activeHabits.length}</span>
          </div>

          <div style={{ ...styles.habitList, flexGrow: activeHabits.length > 0 ? 1 : 0, minHeight: 'auto' }}>
            {activeHabits.map((habit) => {
              const stats = calculateHabitStats(habit);
              const isActive = activeId === habit.id;

              return (
                <button
                  key={habit.id}
                  onClick={() => handleSelect(habit.id)}
                  className={`habit-color-${habit.color}`}
                  style={{
                    ...styles.navItem,
                    ...(isActive ? styles.navItemActive : {}),
                    borderLeft: isActive ? '3px solid var(--theme-color)' : '3px solid transparent',
                    paddingLeft: isActive ? '13px' : '16px'
                  }}
                >
                  <span 
                    style={{
                      ...styles.colorIndicator,
                      backgroundColor: 'var(--theme-color)',
                      boxShadow: '0 0 8px var(--theme-glow)'
                    }} 
                  />
                  <span style={styles.habitName}>{habit.name}</span>
                  
                  {stats.currentStreak > 0 && (
                    <span className="badge badge-streak" style={styles.streakBadge}>
                      <svg viewBox="0 0 24 24" width="12" height="12">
                        <path d="M13.5 2C13.5 2 12 4.5 10.5 6c-1.5 1.5-2.5 3.5-2.5 5.5C8 16 11.5 19.5 16 19.5c4.5 0 7.5-3.5 7.5-7.5 0-3-1.5-5.5-3.5-7-1.5 1.5-2.5 3-2.5 5.5 0 2-1 3.5-3 3.5s-2-2-2-3c0-3.5 2.5-6.5 2.5-9z"/>
                      </svg>
                      {stats.currentStreak}
                    </span>
                  )}
                </button>
              );
            })}

            {activeHabits.length === 0 && (
              <div style={styles.emptyState}>No active habits yet.</div>
            )}
          </div>

          {completedHabits.length > 0 && (
            <>
              <div style={styles.separator} />
              <div 
                onClick={() => setIsHistoryCollapsed(!isHistoryCollapsed)} 
                style={{ ...styles.sectionHeader, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', userSelect: 'none' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <svg 
                    viewBox="0 0 24 24" 
                    width="12" 
                    height="12" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2.5"
                    style={{ transform: isHistoryCollapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 0.15s ease' }}
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span>Completed / History</span>
                </div>
                <span style={styles.countBadge}>{completedHabits.length}</span>
              </div>

              {!isHistoryCollapsed && (
                <div style={{ ...styles.habitList, flexGrow: 1, maxHeight: '200px' }}>
                  {completedHabits.map((habit) => {
                    const isActive = activeId === habit.id;

                    return (
                      <button
                        key={habit.id}
                        onClick={() => handleSelect(habit.id)}
                        className={`habit-color-${habit.color}`}
                        style={{
                          ...styles.navItem,
                          ...(isActive ? styles.navItemActive : {}),
                          opacity: 0.65,
                          borderLeft: isActive ? '3px solid var(--theme-color)' : '3px solid transparent',
                          paddingLeft: isActive ? '13px' : '16px'
                        }}
                      >
                        <span 
                          style={{
                            ...styles.colorIndicator,
                            backgroundColor: 'var(--theme-color)',
                            boxShadow: '0 0 8px var(--theme-glow)'
                          }} 
                        />
                        <span style={{ ...styles.habitName, textDecoration: 'line-through' }}>{habit.name}</span>
                        
                        <span className="badge" style={{ padding: '2px 6px', fontSize: '0.7rem', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.25)', background: 'rgba(16, 185, 129, 0.1)' }}>
                          Ended
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </nav>
        <div style={styles.footer}>
          <button onClick={onAddHabit} style={styles.addBtn}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight: '8px'}}>
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Add Habit
          </button>
          <button onClick={onOpenBackup} style={styles.themeToggleBtn} title="Backup & Restore Data">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            Backup & Restore
          </button>
          <button onClick={onToggleTheme} style={styles.themeToggleBtn} title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}>
            {theme === 'light' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}>
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '8px'}}>
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
              </svg>
            )}
            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </aside>
    </>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  sidebar: {
    width: 'var(--sidebar-width)',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    padding: '24px',
    borderRadius: '0px 24px 24px 0px',
    borderLeft: 'none',
    flexShrink: 0,
    zIndex: 90,
    transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  header: {
    marginBottom: '32px'
  },
  logoContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  logoIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    background: 'rgba(96, 165, 250, 0.1)',
    border: '1.5px solid rgba(96, 165, 250, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  logoText: {
    fontSize: '1.25rem',
    fontWeight: 700,
    background: 'var(--logo-gradient)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    letterSpacing: '-0.02em'
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    flexGrow: 1,
    overflowY: 'auto'
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    borderRadius: '10px',
    color: 'var(--text-secondary)',
    fontWeight: 500,
    textAlign: 'left',
    width: '100%',
    transition: 'all 0.15s ease'
  },
  navItemActive: {
    background: 'rgba(255, 255, 255, 0.05)',
    color: 'var(--text-primary)',
  },
  navIcon: {
    marginRight: '12px'
  },
  separator: {
    height: '1px',
    background: 'var(--border-color)',
    margin: '16px 0'
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--text-muted)',
    padding: '0 8px 8px 8px'
  },
  countBadge: {
    background: 'rgba(255, 255, 255, 0.05)',
    padding: '2px 8px',
    borderRadius: '10px',
    fontSize: '0.7rem'
  },
  habitList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    overflowY: 'auto',
    flexGrow: 1
  },
  colorIndicator: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    marginRight: '12px',
    flexShrink: 0
  },
  habitName: {
    flexGrow: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontSize: '0.92rem'
  },
  streakBadge: {
    padding: '2px 6px',
    fontSize: '0.75rem'
  },
  emptyState: {
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    padding: '16px 8px',
    lineHeight: '1.4',
    textAlign: 'center'
  },
  addBtn: {
    padding: '12px 16px',
    borderRadius: '12px',
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1.5px dashed var(--border-color)',
    color: 'var(--text-primary)',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%'
  },
  themeToggleBtn: {
    marginTop: '8px',
    padding: '12px 16px',
    borderRadius: '12px',
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1.5px solid var(--border-color)',
    color: 'var(--text-primary)',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    cursor: 'pointer'
  },
  footer: {
    display: 'flex',
    flexDirection: 'column',
    marginTop: 'auto',
    gap: '2px'
  },
  mobileToggle: {
    display: 'none',
    position: 'fixed',
    top: '16px',
    left: '16px',
    zIndex: 100,
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    background: '#090d16',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.4)'
  },
  overlay: {
    display: 'none',
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    backdropFilter: 'blur(4px)',
    zIndex: 85
  }
};

// Insert media query CSS overrides
if (typeof window !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.innerText = `
    @media (max-width: 768px) {
      aside.glass-panel {
        position: fixed !important;
        left: 0;
        top: 0;
        bottom: 0;
        transform: translateX(-100%);
        border-radius: 0px !important;
        width: 260px !important;
      }
      button[style*="display: none"] {
        display: flex !important;
      }
      div[style*="display: none"] {
        display: block !important;
      }
    }
  `;
  document.head.appendChild(styleSheet);
}
