import React from 'react';
import styles from './TopBar.module.css';

export default function TopBar({ title, onBack, right }) {
  return (
    <div className={styles.bar}>
      <div className={styles.side}>
        {onBack ? (
          <button className={styles.backButton} onClick={onBack} aria-label="Go back">
            ←
          </button>
        ) : null}
      </div>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.side}>{right}</div>
    </div>
  );
}
