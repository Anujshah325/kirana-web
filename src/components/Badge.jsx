import React from 'react';
import styles from './Badge.module.css';

export default function Badge({ label, variant = 'muted' }) {
  return <span className={[styles.badge, styles[variant]].join(' ')}>{label}</span>;
}
