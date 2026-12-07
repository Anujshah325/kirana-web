import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import EmptyState from '../../components/EmptyState';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { placeOrder } from '../../api/orders';
import styles from './Buyer.module.css';
import { getErrorMessage } from '../../api/errors';

export default function CartScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { shop, items, updateQuantity, removeItem, addCustomItem, clearCart } = useCart();
  const { user } = useAuth();

  const [customItemText, setCustomItemText] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(!!location.state?.promptCustomItem);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  const handleAddCustom = () => {
    if (!customItemText.trim()) return;
    addCustomItem(customItemText.trim());
    setCustomItemText('');
    setShowCustomInput(false);
  };

  const handlePlaceOrder = async () => {
    setError('');
    if (!user) {
      // Ordering requires an account — send them to log in as a buyer,
      // then bounce straight back here with the cart still intact
      // (CartContext lives at the app root, so it survives this trip).
      navigate('/phone-entry', { state: { role: 'buyer', returnTo: '/cart' } });
      return;
    }
    setPlacing(true);
    try {
      const order = await placeOrder({
        shop_id: shop.id,
        source: 'catalog',
        items: items.map((i) => ({
          requested_name: i.requested_name,
          quantity: i.quantity,
          product_id: i.product_id,
        })),
      });
      clearCart();
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not place order. Please try again.'));
    } finally {
      setPlacing(false);
    }
  };

  if (!shop || items.length === 0) {
    return (
      <div className={styles.screen}>
        <TopBar title="Cart" onBack={() => navigate(-1)} />
        <EmptyState
          title="Your cart is empty"
          subtitle={shop ? 'Add items from the catalog to get started.' : 'Scan a shop QR code to start shopping.'}
        />
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <TopBar title="Cart" onBack={() => navigate(-1)} />
      <div className={['screen-scroll', styles.list].join(' ')}>
        <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: '0 0 4px' }}>Ordering from</p>
        <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 16px' }}>
          {shop.shop_name}
        </p>

        {items.map((item) => (
          <Card key={item.key} className={styles.cartItemCard}>
            <div className={styles.cartItemRow}>
              <div>
                <p className={styles.cartItemName}>{item.requested_name}</p>
                {item.price != null && <p className={styles.cartItemPrice}>₹{Number(item.price).toFixed(2)} each</p>}
              </div>
              <div className={styles.qtyControls}>
                <button className={styles.qtyButton} onClick={() => updateQuantity(item.key, item.quantity - 1)}>
                  −
                </button>
                <span className={styles.qtyValue}>{item.quantity}</span>
                <button className={styles.qtyButton} onClick={() => updateQuantity(item.key, item.quantity + 1)}>
                  +
                </button>
              </div>
            </div>
          </Card>
        ))}

        {showCustomInput ? (
          <Card>
            <Input
              label="Item name"
              value={customItemText}
              onChange={setCustomItemText}
              placeholder="e.g. Parle-G biscuits"
            />
            <Button title="Add to Cart" onClick={handleAddCustom} variant="outline" />
          </Card>
        ) : (
          <button className={styles.customItemLink} onClick={() => setShowCustomInput(true)}>
            + Add another item by name
          </button>
        )}

        {error ? <p style={{ color: 'var(--color-danger)', fontSize: 13 }}>{error}</p> : null}

        <Button title={user ? 'Place Order' : 'Log In to Place Order'} onClick={handlePlaceOrder} loading={placing} />
      </div>
    </div>
  );
}
