import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { HabitDetail } from './components/HabitDetail';
import { HabitModal } from './components/HabitModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { BackupModal } from './components/BackupModal';
import type { Habit } from './utils/storage';
import {
  getHabits,
  seedDataIfEmpty,
  addHabit,
  updateHabit,
  deleteHabit,
  toggleStamp,
  setAllStampsForDay
} from './utils/storage';
import './App.css';

function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [activeId, setActiveId] = useState<string>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('tick_tracker_theme') as 'light' | 'dark') || 'dark';
  });
  
  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [habitToEdit, setHabitToEdit] = useState<Habit | null>(null);
  
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [habitToDelete, setHabitToDelete] = useState<string | null>(null);
  
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  // Sync theme to DOM class and localStorage
  useEffect(() => {
    localStorage.setItem('tick_tracker_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  // Load and seed data on initial mount
  useEffect(() => {
    const loadedHabits = seedDataIfEmpty();
    setHabits(loadedHabits);
  }, []);

  const handleToggleStamp = (habitId: string, dateStr: string, stampIndex: number) => {
    try {
      toggleStamp(habitId, dateStr, stampIndex);
      setHabits(getHabits());
    } catch (err) {
      console.error('Failed to toggle stamp:', err);
    }
  };

  const handleToggleAllStamps = (habitId: string, dateStr: string, isDone: boolean) => {
    try {
      setAllStampsForDay(habitId, dateStr, isDone);
      setHabits(getHabits());
    } catch (err) {
      console.error('Failed to toggle all stamps:', err);
    }
  };


  const handleOpenAddModal = () => {
    setHabitToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (habit: Habit) => {
    setHabitToEdit(habit);
    setIsModalOpen(true);
  };

  const handleOpenConfirmDelete = (id: string) => {
    setHabitToDelete(id);
    setIsConfirmOpen(true);
  };

  const handleSaveHabit = (habitData: Omit<Habit, 'id' | 'stamps' | 'createdAt'>) => {
    if (habitToEdit) {
      updateHabit(habitToEdit.id, habitData);
    } else {
      addHabit(habitData);
    }
    setHabits(getHabits());
    setIsModalOpen(false);
    setHabitToEdit(null);
  };

  const handleDeleteHabit = () => {
    if (habitToDelete) {
      deleteHabit(habitToDelete);
      setHabits(getHabits());
      if (activeId === habitToDelete) {
        setActiveId('dashboard');
      }
      setIsConfirmOpen(false);
      setHabitToDelete(null);
    }
  };

  const activeHabit = habits.find((h) => h.id === activeId);

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <Sidebar
        habits={habits}
        activeId={activeId}
        setActiveId={setActiveId}
        onAddHabit={handleOpenAddModal}
        theme={theme}
        onToggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
        onOpenBackup={() => setIsBackupOpen(true)}
      />

      {/* Main View Area */}
      <main className="main-content">
        {activeId === 'dashboard' ? (
          <Dashboard
            habits={habits}
            onToggleStamp={handleToggleStamp}
            onToggleAllStamps={handleToggleAllStamps}
            setActiveId={setActiveId}
          />
        ) : activeHabit ? (
          <HabitDetail
            habit={activeHabit}
            onToggleStamp={handleToggleStamp}
            onEditHabit={handleOpenEditModal}
            onDeleteHabit={handleOpenConfirmDelete}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <h2>Habit not found</h2>
            <button onClick={() => setActiveId('dashboard')} style={{ marginTop: '12px', color: '#60a5fa' }}>
              Go back to Dashboard
            </button>
          </div>
        )}
      </main>

      {/* Add / Edit Habit Modal Overlay */}
      <HabitModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveHabit}
        habitToEdit={habitToEdit}
      />

      {/* Delete Confirmation Modal Overlay */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Delete Habit"
        message="Are you sure you want to delete this habit? All recorded stamps and streaks will be permanently erased. This action cannot be undone."
        onConfirm={handleDeleteHabit}
        onCancel={() => setIsConfirmOpen(false)}
      />

      {/* Backup and Restore Modal Overlay */}
      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        habits={habits}
        onImportComplete={() => setHabits(getHabits())}
      />
    </div>
  );
}

export default App;
