import React from 'react';
import { NavLink } from 'react-router-dom';
import { IoQrCodeOutline, IoReceiptOutline, IoWalletOutline, IoPersonOutline } from 'react-icons/io5';
import styles from './BottomNav.module.css';

const TABS = [
  { to: '/buyer/home', label: 'Scan', Icon: IoQrCodeOutline },
  { to: '/orders', label: 'Orders', Icon: IoReceiptOutline },
  { to: '/expenses', label: 'Spending', Icon: IoWalletOutline },
  { to: '/buyer/profile', label: 'Profile', Icon: IoPersonOutline },
];

export default function BuyerBottomNav() {
  return (
    <nav className={styles.nav}>
      {TABS.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => [styles.tab, isActive ? styles.active : ''].join(' ')}
        >
          <Icon size={22} />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
