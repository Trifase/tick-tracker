import React from 'react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div style={styles.overlay}>
      <div className="glass-panel" style={styles.dialog}>
        <h3 style={styles.title}>{title}</h3>
        <p style={styles.message}>{message}</p>
        <div style={styles.actions}>
          <button onClick={onCancel} style={styles.cancelBtn}>
            Cancel
          </button>
          <button onClick={onConfirm} style={styles.confirmBtn}>
            Delete Habit
          </button>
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
    backgroundColor: 'rgba(2, 6, 23, 0.7)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    animation: 'fadeIn 0.2s ease-out'
  },
  dialog: {
    width: '90%',
    maxWidth: '400px',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    border: '1px solid rgba(239, 68, 68, 0.2)', // Red glow touch for delete
    boxShadow: '0 10px 25px -5px rgba(239, 68, 68, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.3)'
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 600,
    color: '#ef4444'
  },
  message: {
    fontSize: '0.95rem',
    color: '#94a3b8',
    lineHeight: '1.5'
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '8px'
  },
  cancelBtn: {
    padding: '10px 16px',
    borderRadius: '8px',
    background: 'rgba(255, 255, 255, 0.05)',
    fontWeight: 500,
    fontSize: '0.9rem',
    border: '1px solid rgba(255, 255, 255, 0.05)'
  },
  confirmBtn: {
    padding: '10px 16px',
    borderRadius: '8px',
    background: '#ef4444',
    color: '#fff',
    fontWeight: 500,
    fontSize: '0.9rem',
    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.2)'
  }
};
