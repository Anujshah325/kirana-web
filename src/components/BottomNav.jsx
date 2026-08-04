import React from 'react';
import { NavLink } from 'react-router-dom';
import { IoReceiptOutline, IoCubeOutline, IoBarChartOutline, IoStorefrontOutline } from 'react-icons/io5';
import styles from './BottomNav.module.css';

const TABS = [
  { to: '/orders', label: 'Orders', Icon: IoReceiptOutline },
  { to: '/catalog', label: 'Catalog', Icon: IoCubeOutline },
  { to: '/sales', label: 'Sales', Icon: IoBarChartOutline },
  { to: '/profile', label: 'Shop', Icon: IoStorefrontOutline },
];

export default function BottomNav() {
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
