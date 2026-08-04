import React from 'react';
import styles from './Button.module.css';

export default function Button({ title, onClick, variant = 'primary', disabled = false, loading = false, type = 'button', style }) {
  const classNames = [
    styles.base,
    variant === 'outline' && styles.outline,
    variant === 'danger' && styles.danger,
    variant === 'primary' && styles.primary,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classNames}
      onClick={onClick}
      disabled={disabled || loading}
      style={style}
    >
      {loading ? <span className={styles.spinner} /> : title}
    </button>
  );
}
