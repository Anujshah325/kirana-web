import React from 'react';
import { NavLink } from 'react-router-dom';
import { IoQrCodeOutline, IoReceiptOutline, IoWalletOutline, IoPersonOutline } from 'react-icons/io5';
import styles from '../BottomNav.module.css';

const TABS = [
  { to: '/', label: 'Shop', Icon: IoQrCodeOutline, end: true },
  { to: '/orders', label: 'Orders', Icon: IoReceiptOutline },
  { to: '/expenses', label: 'Spending', Icon: IoWalletOutline },
  { to: '/profile', label: 'Profile', Icon: IoPersonOutline },
];

export default function CustomerBottomNav() {
  return (
    <nav className={styles.nav}>
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => [styles.tab, isActive ? styles.active : ''].join(' ')}
        >
          <Icon size={22} />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
