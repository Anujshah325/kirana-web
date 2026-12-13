import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import BottomNav from './BottomNav';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const { isPreview, shop } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ height: '100%', position: 'relative', display: 'flex', flexDirection: 'column' }}>
      {!isPreview && shop?.is_active === false ? (
        <div role="status" style={{
          backgroundColor: '#FFF3E0',
          borderBottom: '1px solid #ED6C02',
          padding: '10px 16px',
          color: '#8a3c00',
          fontSize: '13px',
          lineHeight: 1.4,
        }}>
          <b>Your shop is paused.</b> Customers can't place new orders right now. You can still complete
          orders already placed. Please contact the Kirana team.
        </div>
      ) : null}
      {isPreview ? (
        <div style={{
          backgroundColor: '#FDECEC',
          borderBottom: '2px solid #C1121F',
          padding: '10px 16px',
          color: '#1A1A1A',
          fontSize: '13px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
          position: 'sticky',
          top: 0,
          zIndex: 1000
        }}>
          <div>
            <span style={{ fontWeight: '700', color: '#C1121F' }}>Draft Preview: </span>
            <span>Testing catalogue for <b>{shop?.shop_name}</b>. Items added will transfer upon verification.</span>
          </div>
          <button
            onClick={() => navigate('/login')}
            style={{
              backgroundColor: '#C1121F',
              color: '#FFFFFF',
              border: 'none',
              padding: '7px 14px',
              borderRadius: '8px',
              fontWeight: '700',
              fontSize: '12px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(193, 18, 31, 0.3)'
            }}
          >
            Verify Now ➔
          </button>
        </div>
      ) : null}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <Outlet />
      </div>
      <BottomNav />
    </div>
  );
}
