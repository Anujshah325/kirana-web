import React from 'react';
import styles from './LoadingView.module.css';

export default function LoadingView() {
  return (
    <div className={styles.container}>
      <span className={styles.spinner} />
    </div>
  );
}
