import React from 'react';
import styles from './EmptyState.module.css';

export default function EmptyState({ Icon, title, subtitle }) {
  return (
    <div className={styles.container}>
      {Icon ? <Icon size={48} color="var(--color-muted)" /> : null}
      <p className={styles.title}>{title}</p>
      {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
    </div>
  );
}
