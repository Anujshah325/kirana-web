import React from 'react';
import { Outlet } from 'react-router-dom';
import CustomerBottomNav from './CustomerBottomNav';

export default function CustomerLayout() {
  return (
    <div style={{ height: '100%', position: 'relative' }}>
      <div className="screen-scroll">
        <Outlet />
      </div>
      <CustomerBottomNav />
    </div>
  );
}
