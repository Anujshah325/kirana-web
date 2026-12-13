import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { IoGridOutline, IoStorefrontOutline, IoPeopleOutline, IoReceiptOutline } from 'react-icons/io5';
import { useAuth } from '../../context/AuthContext';
import styles from './Admin.module.css';

const LINKS = [
  { to: '/admin', label: 'Overview', Icon: IoGridOutline, end: true },
  { to: '/admin/shops', label: 'Shops', Icon: IoStorefrontOutline },
  { to: '/admin/users', label: 'People', Icon: IoPeopleOutline },
  { to: '/admin/orders', label: 'Orders', Icon: IoReceiptOutline },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const handleLogout = () => {
    if (window.confirm('Log out of the admin dashboard?')) logout();
  };
  return (
    <div className={styles.shell}>
      <nav className={styles.sidebar} aria-label="Admin">
        <div className={styles.brand}>
          Kirana<small>Admin</small>
        </div>
        {LINKS.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => [styles.navLink, isActive ? styles.active : ''].join(' ')}>
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
        <div className={styles.sidebarFoot}>
          <span className={styles.who}>Signed in as {user?.phone_number}</span>
          <button className={styles.smallBtn} onClick={handleLogout}>
            Log out
          </button>
        </div>
      </nav>
      <main className={styles.main}>
        <div className={styles.content}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
