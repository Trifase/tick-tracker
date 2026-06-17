import React, { useState } from 'react';
import type { Habit } from '../utils/storage';
import { mergeImportedHabits } from '../utils/storage';
import { ICONS } from './HabitModal';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  habits: Habit[];
  onImportComplete: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  habits,
  onImportComplete
}) => {
  // Export states
  const [selectedIds, setSelectedIds] = useState<string[]>(() => habits.map(h => h.id));
  
  // Import states
  const [importedData, setImportedData] = useState<Habit[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  if (!isOpen) return null;

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(habits.map(h => h.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleExport = () => {
    if (selectedIds.length === 0) {
      alert('Please select at least one habit to export.');
      return;
    }

    const exportList = habits.filter(h => selectedIds.includes(h.id));
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportList, null, 2));
    
    const downloadAnchor = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tick-tracker-backup-${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setErrorMsg('');
    setSuccessMsg('');
    setImportedData(null);

    fileReader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        if (!Array.isArray(parsed)) {
          throw new Error('Backup file must be a JSON array of habits.');
        }

        // Basic schema validation
        const isValid = parsed.every(h => 
          typeof h === 'object' && h !== null && 'name' in h && 'frequency' in h
        );

        if (!isValid) {
          throw new Error('Invalid backup file. Missing habit properties (name, frequency).');
        }

        setImportedData(parsed as Habit[]);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to parse JSON file.');
      }
    };

    fileReader.readAsText(files[0]);
  };

  const handleConfirmImport = () => {
    if (!importedData) return;

    try {
      mergeImportedHabits(importedData);
      setSuccessMsg(`Successfully imported ${importedData.length} habits!`);
      setImportedData(null);
      
      // Notify parent to refresh state
      setTimeout(() => {
        onImportComplete();
        onClose();
        // Reset success state after closing
        setSuccessMsg('');
      }, 1500);
    } catch (err) {
      setErrorMsg('Failed to import and save habits data.');
    }
  };

  const getStampIconSVG = (key: string) => {
    const found = ICONS.find(ico => ico.key === key);
    return found ? found.svg : ICONS[0].svg;
  };

  // Compute counts for previews
  const getCompletionsCount = (h: Habit) => {
    let total = 0;
    Object.values(h.stamps || {}).forEach(arr => {
      total += arr.filter(Boolean).length;
    });
    return total;
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div 
        className="glass-panel" 
        style={styles.modalCard}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={styles.header}>
          <div>
            <h3 style={styles.title}>Backup & Restore Data</h3>
            <p style={styles.subtitle}>Export your goals & history or import a saved JSON backup</p>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Content - Two Sections */}
        <div style={styles.contentGrid}>
          
          {/* Section 1: Export */}
          <div style={styles.sectionCard}>
            <h4 style={styles.sectionTitle}>1. Export Habits</h4>
            
            {habits.length === 0 ? (
              <div style={styles.emptyText}>No habits available to export.</div>
            ) : (
              <>
                <div style={styles.selectHeader}>
                  <label style={styles.checkboxLabel}>
                    <input 
                      type="checkbox" 
                      checked={selectedIds.length === habits.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      style={styles.checkboxInput}
                    />
                    <span>Select All ({habits.length})</span>
                  </label>
                </div>

                <div style={styles.habitListScroll}>
                  {habits.map(h => {
                    const isChecked = selectedIds.includes(h.id);
                    const completedCount = getCompletionsCount(h);
                    return (
                      <label key={h.id} style={{
                        ...styles.habitItemRow,
                        background: isChecked ? 'rgba(255, 255, 255, 0.03)' : 'transparent'
                      }} className={`habit-color-${h.color}`}>
                        <div style={styles.habitLeft}>
                          <input 
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSelect(h.id)}
                            style={styles.checkboxInput}
                          />
                          <div style={styles.iconWrapper}>
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="var(--theme-color)">
                              {getStampIconSVG(h.stampIcon)}
                            </svg>
                          </div>
                          <span style={styles.habitName}>{h.name}</span>
                        </div>
                        <span style={styles.stampsBadge}>
                          {completedCount} stamps
                        </span>
                      </label>
                    );
                  })}
                </div>

                <button 
                  onClick={handleExport} 
                  style={styles.actionBtn}
                  disabled={selectedIds.length === 0}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight: '8px'}}>
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                  </svg>
                  Export Selected ({selectedIds.length})
                </button>
              </>
            )}
          </div>

          {/* Section 2: Import */}
          <div style={styles.sectionCard}>
            <h4 style={styles.sectionTitle}>2. Import Backup</h4>
            
            <div style={styles.dropzone}>
              <input 
                type="file" 
                accept=".json"
                onChange={handleFileChange}
                style={styles.fileInput}
                id="json-file-uploader"
              />
              <label htmlFor="json-file-uploader" style={styles.dropzoneLabel}>
                <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginBottom: '10px'}}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
                <span>Click to Upload Backup JSON</span>
                <span style={styles.fileHint}>Supports .json files</span>
              </label>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div style={styles.errorBanner}>
                {errorMsg}
              </div>
            )}

            {/* Success Message */}
            {successMsg && (
              <div style={styles.successBanner}>
                {successMsg}
              </div>
            )}

            {/* Import Preview */}
            {importedData && (
              <div style={styles.previewContainer}>
                <h5 style={styles.previewTitle}>File Details:</h5>
                <div style={styles.previewStats}>
                  <strong>{importedData.length}</strong> habits detected in backup file.
                </div>
                
                <div style={styles.previewScroll}>
                  {importedData.map((h, i) => {
                    const count = getCompletionsCount(h);
                    return (
                      <div key={i} style={styles.previewItemRow}>
                        <div style={styles.previewLeft}>
                          <div style={{...styles.iconWrapper, background: 'rgba(255,255,255,0.05)'}}>
                            <svg viewBox="0 0 24 24" width="12" height="12" fill="var(--text-primary)">
                              {getStampIconSVG(h.stampIcon)}
                            </svg>
                          </div>
                          <span style={styles.previewHabitName}>{h.name}</span>
                        </div>
                        <span style={styles.previewStamps}>{count} stamps</span>
                      </div>
                    );
                  })}
                </div>

                <div style={styles.previewWarning}>
                  💡 Habits matching existing ones by ID or Name will be merged. Other habits will be added as new.
                </div>

                <button 
                  onClick={handleConfirmImport} 
                  style={{...styles.actionBtn, background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', color: '#ffffff'}}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight: '8px'}}>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                  Confirm Import & Merge
                </button>
              </div>
            )}
          </div>

        </div>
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
    backgroundColor: 'rgba(2, 6, 23, 0.4)',
    backdropFilter: 'blur(10px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 900,
    padding: '20px'
  },
  modalCard: {
    width: '100%',
    maxWidth: '850px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    padding: '32px',
    gap: '24px',
    overflowY: 'auto'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '16px'
  },
  title: {
    fontSize: '1.4rem',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  subtitle: {
    fontSize: '0.88rem',
    color: 'var(--text-muted)',
    marginTop: '4px'
  },
  closeBtn: {
    color: 'var(--text-muted)',
    padding: '6px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s ease',
    cursor: 'pointer',
    background: 'none',
    border: 'none'
  },
  contentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
    gap: '24px'
  },
  sectionCard: {
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(255,255,255,0.01)',
    border: '1px solid var(--border-color)',
    borderRadius: '16px',
    padding: '24px',
    gap: '16px',
    minHeight: '400px'
  },
  sectionTitle: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  emptyText: {
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '0.9rem',
    padding: '40px 0'
  },
  selectHeader: {
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '12px'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '0.9rem',
    color: 'var(--text-primary)',
    cursor: 'pointer'
  },
  checkboxInput: {
    width: '16px',
    height: '16px',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  habitListScroll: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxHeight: '220px',
    overflowY: 'auto',
    flexGrow: 1,
    paddingRight: '6px'
  },
  habitItemRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px',
    borderRadius: '10px',
    cursor: 'pointer',
    border: '1px solid rgba(255,255,255,0.02)',
    transition: 'all 0.15s ease'
  },
  habitLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  iconWrapper: {
    width: '24px',
    height: '24px',
    borderRadius: '6px',
    background: 'rgba(255, 255, 255, 0.03)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  habitName: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--text-primary)'
  },
  stampsBadge: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    background: 'rgba(255,255,255,0.03)',
    padding: '3px 8px',
    borderRadius: '6px'
  },
  actionBtn: {
    width: '100%',
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid var(--border-color)',
    background: 'rgba(255, 255, 255, 0.03)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    marginTop: 'auto'
  },
  dropzone: {
    position: 'relative',
    border: '2px dashed var(--border-color)',
    borderRadius: '14px',
    padding: '24px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  fileInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    cursor: 'pointer'
  },
  dropzoneLabel: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    fontSize: '0.9rem',
    color: 'var(--text-primary)',
    cursor: 'pointer'
  },
  fileHint: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '6px'
  },
  errorBanner: {
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.25)',
    borderRadius: '10px',
    color: '#f87171',
    fontSize: '0.85rem'
  },
  successBanner: {
    padding: '12px 16px',
    background: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.25)',
    borderRadius: '10px',
    color: '#34d399',
    fontSize: '0.85rem',
    textAlign: 'center'
  },
  previewContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    flexGrow: 1
  },
  previewTitle: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  previewStats: {
    fontSize: '0.82rem',
    color: 'var(--text-secondary)'
  },
  previewScroll: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    maxHeight: '130px',
    overflowY: 'auto',
    paddingRight: '6px'
  },
  previewItemRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 10px',
    background: 'rgba(255, 255, 255, 0.01)',
    border: '1px solid rgba(255,255,255,0.03)',
    borderRadius: '8px'
  },
  previewLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  previewHabitName: {
    fontSize: '0.85rem',
    fontWeight: 500,
    color: 'var(--text-primary)'
  },
  previewStamps: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)'
  },
  previewWarning: {
    fontSize: '0.75rem',
    color: '#fbbf24',
    background: 'rgba(251, 191, 36, 0.05)',
    padding: '8px 12px',
    borderRadius: '8px',
    lineHeight: '1.4'
  }
};
