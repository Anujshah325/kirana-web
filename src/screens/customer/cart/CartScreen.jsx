import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoCartOutline } from 'react-icons/io5';
import TopBar from '../../../components/TopBar';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import { createOrder } from '../../../api/customer/orders';
import { getErrorMessage } from '../../../api/errors';
import { useCart } from '../../../context/CartContext';
import styles from '../Buyer.module.css';

export default function CartScreen() {
  const navigate = useNavigate();
  const cart = useCart();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  // A ref, not just state: two taps in the same instant both see
  // placing === false before React re-renders, and would place 2 orders.
  const submitting = useRef(false);

  // Straight to the shop (not history back: the cart may have been
  // opened directly, e.g. after a reload, with no shop page behind it).
  const backToShop = () =>
    cart.shop?.qr_token ? navigate(`/shop/${encodeURIComponent(cart.shop.qr_token)}`) : navigate('/');

  const handlePlaceOrder = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setError('');
    setPlacing(true);
    try {
      const allFromCatalog = cart.items.every((i) => i.product_id);
      const order = await createOrder({
        shop_id: cart.shop.id,
        // free-typed items make it a text order
        source: allFromCatalog ? 'catalog' : 'text',
        items: cart.items.map((i) => ({
          requested_name: i.requested_name,
          quantity: i.quantity,
          product_id: i.product_id || null,
        })),
      });
      cart.clearCart();
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not place the order. Please try again.'));
    } finally {
      submitting.current = false;
      setPlacing(false);
    }
  };

  if (!cart.shop || cart.items.length === 0) {
    return (
      <div className={styles.screen}>
        <TopBar title="Cart" onBack={() => navigate('/')} />
        <EmptyState Icon={IoCartOutline} title="Your cart is empty" subtitle="Scan a shop's QR code to start an order." />
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <TopBar title="Cart" onBack={backToShop} />
      <div className={styles.content}>
        <p className={styles.meta}>
          Ordering from <b>{cart.shop.shop_name}</b>
        </p>

        {cart.items.map((item) => (
          <Card key={item.key}>
            <div className={styles.row}>
              <div className={styles.grow}>
                <p className={styles.title}>{item.requested_name}</p>
                <p className={styles.meta}>
                  {item.price != null ? `₹${Number(item.price).toFixed(2)} each` : 'Price set by the shop'}
                </p>
              </div>
              <div className={styles.stepper}>
                <button className={styles.stepBtn} onClick={() => cart.setQuantity(item.key, item.quantity - 1)} aria-label="Decrease">−</button>
                <span className={styles.qty}>{item.quantity}</span>
                <button className={styles.stepBtn} onClick={() => cart.setQuantity(item.key, item.quantity + 1)} aria-label="Increase">+</button>
              </div>
            </div>
          </Card>
        ))}

        <Card>
          <div className={styles.row}>
            <span className={styles.title}>Estimated total</span>
            <span className={styles.price}>₹{cart.knownTotal.toFixed(2)}{cart.hasUnpriced ? ' +' : ''}</span>
          </div>
          <p className={styles.meta}>
            The shop confirms availability and prices, then sends you the final bill.
            {cart.hasUnpriced ? ' Items you typed in are priced by the shop.' : ''}
          </p>
        </Card>

        {error ? <p className={styles.error}>{error}</p> : null}
        <Button title="Place order" onClick={handlePlaceOrder} loading={placing} />
        <button className={styles.linkButton} onClick={backToShop}>+ Add more items</button>
      </div>
    </div>
  );
}
