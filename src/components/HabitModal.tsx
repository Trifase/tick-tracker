import React, { useState, useEffect } from 'react';
import type { Habit } from '../utils/storage';

interface HabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habitData: Omit<Habit, 'id' | 'stamps' | 'createdAt'>) => void;
  habitToEdit?: Habit | null;
}

const COLORS: Array<Habit['color']> = [
  'blue', 'cyan', 'teal', 'emerald', 'lime', 'purple', 'indigo', 'pink', 'rose', 'orange', 'amber'
];

const ICONS: Array<{ key: Habit['stampIcon']; label: string; svg: React.ReactNode }> = [
  {
    key: 'check',
    label: 'Tick',
    svg: <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
  },
  {
    key: 'star',
    label: 'Star',
    svg: <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
  },
  {
    key: 'heart',
    label: 'Heart',
    svg: <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
  },
  {
    key: 'flame',
    label: 'Flame',
    svg: <path d="M13.5 2C13.5 2 12 4.5 10.5 6c-1.5 1.5-2.5 3.5-2.5 5.5C8 16 11.5 19.5 16 19.5c4.5 0 7.5-3.5 7.5-7.5 0-3-1.5-5.5-3.5-7-1.5 1.5-2.5 3-2.5 5.5 0 2-1 3.5-3 3.5s-2-2-2-3c0-3.5 2.5-6.5 2.5-9z" transform="scale(0.85) translate(2, 2)"/>
  },
  {
    key: 'smile',
    label: 'Smile',
    svg: <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
  },
  {
    key: 'sun',
    label: 'Sun',
    svg: <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm1.06-12.37c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.02.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm-12.37 12.37c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06z"/>
  },
  {
    key: 'moon',
    label: 'Moon',
    svg: <path d="M12.3 22h-.1c-5.5 0-10-4.5-10-10 0-4.7 3.2-8.6 7.6-9.7.6-.2 1.2.3 1 1-.9 2.8-.2 6 1.9 8.2 2.1 2.1 5.3 2.8 8.2 1.9.7-.2 1.2.4 1 1-.9 4.3-4.8 7.6-9.6 7.6z" transform="scale(0.85) translate(2, 2)"/>
  },
  {
    key: 'book',
    label: 'Book',
    svg: <path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z" transform="scale(0.9) translate(1, 1)"/>
  },
  {
    key: 'coffee',
    label: 'Coffee',
    svg: <path d="M2 21h18v-2H2v2zM20 8h-2V5c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 2.2 1.8 4 4 4h8c2.2 0 4-1.8 4-4v-3h2c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-2 4h-2V8h2v2z" transform="scale(0.9) translate(1, 1)"/>
  },
  {
    key: 'dumbbell',
    label: 'Dumbbell',
    svg: <path d="M7 5v14c0 .55.45 1 1 1h1c.55 0 1-.45 1-1V5c0-.55-.45-1-1-1H8c-.55 0-1 .45-1 1zm14 0v14c0 .55.45 1 1 1h1c.55 0 1-.45 1-1V5c0-.55-.45-1-1-1h-1c-.55 0-1 .45-1 1zM2 9v6c0 .55.45 1 1 1h2c.55 0 1-.45 1-1V9c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1zm14 0v6c0 .55.45 1 1 1h2c.55 0 1-.45 1-1V9c0-.55-.45-1-1-1h-2c-.55 0-1 .45-1 1zm-6 2h4v2h-4v-2z"/>
  },
  {
    key: 'music',
    label: 'Music',
    svg: <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h6V3h-6z"/>
  },
  {
    key: 'pencil',
    label: 'Write',
    svg: <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
  },
  {
    key: 'check-double',
    label: 'Done All',
    svg: <path d="M22.45 7.42l-1.42-1.41-10.6 10.59-4.94-4.95-1.42 1.42 6.36 6.36 12.02-12.01zm-5.65 0l-1.42-1.41-10.6 10.59-2.82-2.82-1.42 1.42 4.24 4.24 12.02-12.02z"/>
  },
  {
    key: 'compass',
    label: 'Explore',
    svg: <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm2.83-10.83l-5.66 2.83 2.83 5.66 5.66-2.83-2.83-5.66z"/>
  },
  {
    key: 'cloud',
    label: 'Breathe',
    svg: <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"/>
  },
  {
    key: 'droplet',
    label: 'Water',
    svg: <path d="M12 2S4.5 8.5 4.5 13.5c0 4.1 3.4 7.5 7.5 7.5s7.5-3.4 7.5-7.5C19.5 8.5 12 2 12 2z"/>
  },
  {
    key: 'leaf',
    label: 'Nature',
    svg: <path d="M17 2H7c-2.76 0-5 2.24-5 5 0 2.5 1.45 4.66 3.55 5.66L12 22l6.45-9.34C20.55 11.66 22 9.5 22 7c0-2.76-2.24-5-5-5z"/>
  },
  {
    key: 'apple',
    label: 'Food',
    svg: <path d="M12 22c4.97 0 9-3.03 9-8 0-4.5-3.03-7-7-7-.4 0-.8.03-1.2.1C12.4 5.9 11.5 5.3 10.6 5.1L12 2h-2L8.6 5.1C7.5 5.3 6.6 5.9 6.2 7.1 5.8 7 5.4 7 5 7c-3.97 0-7 2.5-7 7 0 4.97 4.03 8 9 8z"/>
  },
  {
    key: 'run',
    label: 'Fitness',
    svg: <path d="M9.8 8.9L7 21h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.7 10.1 16.5 11 18 11V9c-1.2 0-2.4-.6-3.1-1.5L13.9 6c-.4-.6-1.1-1-1.9-1-.3 0-.6.1-.9.2L6 8.3V13h2V9.8l1.8-.9z"/>
  },
  {
    key: 'bicycle',
    label: 'Cycling',
    svg: <path d="M15.5 12c-1.9 0-3.5 1.6-3.5 3.5s1.6 3.5 3.5 3.5 3.5-1.6 3.5-3.5-1.6-3.5-3.5-3.5zm0 5c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5 1.5.7 1.5 1.5-.7 1.5-1.5 1.5zm-11-5C2.6 12 1 13.6 1 15.5S2.6 19 4.5 19 8 17.4 8 15.5 6.4 12 4.5 12zm0 5c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5 1.5.7 1.5 1.5-.7 1.5-1.5 1.5zm8.5-4.5l-1.8-3h-3v2h2.2l1 1.8h-4.9c-.8 0-1.5.7-1.5 1.5v3.2h2v-3.2h4.5l1.6 2.7h2.2z"/>
  },
  {
    key: 'brain',
    label: 'Mind',
    svg: <path d="M12 3c-3.8 0-7 3.1-7 7 0 1.7.6 3.3 1.7 4.5l-2.4 2.4 1.4 1.4 2.4-2.4c1.2 1.1 2.8 1.7 4.5 1.7 3.8 0 7-3.1 7-7s-3.2-7-7-7zm0 12c-2.8 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2.2 5-5 5z"/>
  },
  {
    key: 'clock',
    label: 'Time',
    svg: <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/>
  },
  {
    key: 'lightbulb',
    label: 'Idea',
    svg: <path d="M12 2C7.86 2 4.5 5.36 4.5 9.5c0 2.82 1.55 5.27 3.85 6.56.24.13.4.39.4.67v2.27c0 .55.45 1 1 1h4.5c.55 0 1-.45 1-1v-2.27c0-.28.16-.54.4-.67 2.3-1.29 3.85-3.74 3.85-6.56C19.5 5.36 16.14 2 12 2zm-2 18h4v1h-4v-1z"/>
  },
  {
    key: 'trophy',
    label: 'Goal',
    svg: <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v3c0 2.44 1.72 4.48 4 4.9V19H5v2h14v-2h-2v-4.1c2.28-.42 4-2.46 4-4.9V7c0-1.1-.9-2-2-2zM5 10V7h2v3H5zm14 0h-2V7h2v3z"/>
  },
  {
    key: 'gift',
    label: 'Gift',
    svg: <path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.62 0-2.98 1.28-3 2.9L12 4.7l-.02-.8C11.98 2.28 10.62 1 9 1 7.34 1 6 2.34 6 4c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zM9 3c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm6 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM20 8v3h-7V8h7zm-9 0v3H4V8h7zm-7 5h7v6H4v-6zm9 6v-6h7v6h-7z"/>
  },
  {
    key: 'key',
    label: 'Key',
    svg: <path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v3h3v-3h2v-3H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>
  },
  {
    key: 'target',
    label: 'Focus',
    svg: <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm0-12c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>
  },
  {
    key: 'tree',
    label: 'Nature/Growth',
    svg: <path d="M12 2L4 12h3v5h10v-5h3L12 2zm-1 16h2v4h-2v-4z"/>
  },
  {
    key: 'shield',
    label: 'Habit Shield',
    svg: <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 18.93c-3.95-1.21-7-5.58-7-9.93V6.24l7-3.11 7 3.11v4.76c0 4.35-3.05 8.72-7 9.93z"/>
  },
  {
    key: 'sparkles',
    label: 'Clean/Polish',
    svg: <path d="M12 2L9.5 7.5 4 10l5.5 2.5L12 18l2.5-5.5 5.5-2.5-5.5-2.5L12 2zm7 12l-1 2.2-2.2 1 2.2 1 1 2.2 1-2.2 2.2-1-2.2-1-1-2.2z"/>
  }
];

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  onClose,
  onSave,
  habitToEdit
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState(1);
  const [color, setColor] = useState<Habit['color']>('blue');
  const [stampIcon, setStampIcon] = useState<Habit['stampIcon']>('check');
  const [limitedPeriod, setLimitedPeriod] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const getTodayStr = (offsetDays = 0) => {
    const d = new Date();
    if (offsetDays !== 0) {
      d.setDate(d.getDate() + offsetDays);
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    const todayVal = getTodayStr(0);
    const weekLaterVal = getTodayStr(7);
    if (habitToEdit) {
      setName(habitToEdit.name);
      setDescription(habitToEdit.description);
      setFrequency(habitToEdit.frequency);
      setColor(habitToEdit.color);
      setStampIcon(habitToEdit.stampIcon);
      setLimitedPeriod(habitToEdit.limitedPeriod || false);
      setStartDate(habitToEdit.startDate || todayVal);
      setEndDate(habitToEdit.endDate || weekLaterVal);
    } else {
      setName('');
      setDescription('');
      setFrequency(1);
      setColor('blue');
      setStampIcon('check');
      setLimitedPeriod(false);
      setStartDate(todayVal);
      setEndDate(weekLaterVal);
    }
  }, [habitToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (limitedPeriod && startDate > endDate) {
      alert('Start date cannot be after end date.');
      return;
    }

    onSave({
      name: name.trim(),
      description: description.trim(),
      frequency,
      color,
      stampIcon,
      limitedPeriod,
      startDate: limitedPeriod ? startDate : undefined,
      endDate: limitedPeriod ? endDate : undefined
    });
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div 
        className="glass-panel" 
        style={styles.modal} 
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.header}>
          <h2 style={styles.title}>{habitToEdit ? 'Edit Habit' : 'Create New Habit'}</h2>
          <button onClick={onClose} style={styles.closeBtn}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Habit Name</label>
            <input
              type="text"
              placeholder="e.g. Morning Meditation"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={40}
              autoFocus
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Description (Optional)</label>
            <input
              type="text"
              placeholder="e.g. 15 minutes breathing focus"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={80}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Daily Frequency (Goal)</label>
            <div style={styles.segmentedControl}>
              {[1, 2, 3].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFrequency(f)}
                  style={{
                    ...styles.segmentBtn,
                    ...(frequency === f ? styles.segmentBtnActive : {})
                  }}
                >
                  {f === 1 ? 'Once a day' : f === 2 ? 'Twice a day' : 'Thrice a day'}
                </button>
              ))}
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                id="limited-period-checkbox"
                type="checkbox"
                checked={limitedPeriod}
                onChange={(e) => setLimitedPeriod(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <label htmlFor="limited-period-checkbox" style={{ ...styles.label, textTransform: 'none', margin: 0, cursor: 'pointer' }}>
                Set tracking period (e.g. temporary medication)
              </label>
            </div>
          </div>

          {limitedPeriod && (
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ ...styles.fieldGroup, flex: 1 }}>
                <label style={styles.label}>Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div style={{ ...styles.fieldGroup, flex: 1 }}>
                <label style={styles.label}>End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Habit Color Theme</label>
            <div style={styles.colorGrid}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`habit-color-${c}`}
                  style={{
                    ...styles.colorCircle,
                    ...(color === c ? styles.colorCircleActive : {})
                  }}
                  title={c}
                />
              ))}
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Select Stamp Sticker</label>
            <div style={styles.iconGrid}>
              {ICONS.map((ico) => (
                <button
                  key={ico.key}
                  type="button"
                  onClick={() => setStampIcon(ico.key)}
                  style={{
                    ...styles.iconCircle,
                    ...(stampIcon === ico.key ? styles.iconCircleActive : {})
                  }}
                  title={ico.label}
                >
                  <svg 
                    viewBox="0 0 24 24" 
                    style={{
                      width: '24px', 
                      height: '24px', 
                      fill: stampIcon === ico.key ? '#000' : 'var(--text-primary)'
                    }}
                  >
                    {ico.svg}
                  </svg>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" style={styles.submitBtn}>
            {habitToEdit ? 'Save Changes' : 'Create Habit'}
          </button>
        </form>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.7)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    width: '90%',
    maxWidth: '480px',
    padding: '30px',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 600
  },
  closeBtn: {
    color: '#94a3b8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px',
    borderRadius: '6px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 500,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  segmentedControl: {
    display: 'flex',
    background: 'rgba(0, 0, 0, 0.25)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    borderRadius: '10px',
    padding: '4px'
  },
  segmentBtn: {
    flex: 1,
    padding: '10px 6px',
    borderRadius: '7px',
    fontSize: '0.85rem',
    fontWeight: 500,
    color: '#94a3b8',
    textAlign: 'center'
  },
  segmentBtnActive: {
    background: 'rgba(255, 255, 255, 0.08)',
    color: '#f8fafc',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)'
  },
  colorGrid: {
    display: 'flex',
    gap: '12px',
    padding: '4px 0',
    flexWrap: 'wrap'
  },
  colorCircle: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    background: 'var(--theme-color)',
    border: '3px solid transparent',
    boxShadow: '0 0 10px var(--theme-glow)',
    margin: '2px 0'
  },
  colorCircleActive: {
    borderColor: '#ffffff',
    transform: 'scale(1.15)'
  },
  iconGrid: {
    display: 'flex',
    gap: '12px',
    padding: '4px 0',
    flexWrap: 'wrap'
  },
  iconCircle: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '2px 0'
  },
  iconCircleActive: {
    background: '#ffffff',
    borderColor: '#ffffff',
    transform: 'scale(1.08)'
  },
  submitBtn: {
    marginTop: '10px',
    padding: '14px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
    color: '#ffffff',
    fontWeight: 600,
    fontSize: '1rem',
    boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)',
    textAlign: 'center'
  }
};
export { ICONS };
