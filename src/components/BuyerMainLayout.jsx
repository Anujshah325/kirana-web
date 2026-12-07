import React from 'react';
import { Outlet } from 'react-router-dom';
import BuyerBottomNav from './BuyerBottomNav';

export default function BuyerMainLayout() {
  return (
    <div style={{ height: '100%', position: 'relative' }}>
      <Outlet />
      <BuyerBottomNav />
    </div>
  );
}
