import React from 'react';
import styles from './Card.module.css';

export default function Card({ children, style, className, ...rest }) {
  return (
    <div className={[styles.card, className].filter(Boolean).join(' ')} style={style} {...rest}>
      {children}
    </div>
  );
}
