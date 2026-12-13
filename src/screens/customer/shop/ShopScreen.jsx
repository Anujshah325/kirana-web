import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { IoMicOutline, IoStopCircleOutline, IoStorefrontOutline } from 'react-icons/io5';
import TopBar from '../../../components/TopBar';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import LoadError from '../../../components/LoadError';
import LoadingView from '../../../components/LoadingView';
import { getShopByQr } from '../../../api/customer/shops';
import { getShopCatalog } from '../../../api/customer/catalog';
import { createVoiceOrder } from '../../../api/customer/orders';
import { getErrorMessage } from '../../../api/errors';
import { resolveImageUrl } from '../../../config';
import { useCart } from '../../../context/CartContext';
import { useVoiceRecorder } from '../../../hooks/useVoiceRecorder';
import styles from '../Buyer.module.css';

const PAGE_SIZE = 20;

export default function ShopScreen() {
  const { qrToken } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const cart = useCart();
  const { startShoppingAt } = cart;
  const recorder = useVoiceRecorder();

  const [shop, setShop] = useState(location.state?.shop || null);
  const [shopError, setShopError] = useState('');
  const [products, setProducts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [customName, setCustomName] = useState('');
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const debounceRef = useRef(null);

  // Resolve the shop from the QR token in the URL (works after a reload).
  useEffect(() => {
    let cancelled = false;
    getShopByQr(qrToken)
      .then((s) => {
        if (!cancelled) setShop(s);
      })
      .catch((err) => {
        if (!cancelled) setShopError(getErrorMessage(err, 'This shop could not be found.'));
      });
    return () => {
      cancelled = true;
    };
  }, [qrToken]);

  useEffect(() => {
    if (shop) startShoppingAt(shop);
  }, [shop, startShoppingAt]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput]);

  const load = useCallback(async () => {
    if (!shop) return;
    setLoading(true);
    setLoadError('');
    try {
      const data = await getShopCatalog(shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: 0 });
      setProducts(data.items);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load this shop’s products.'));
    } finally {
      setLoading(false);
    }
  }, [shop, search]);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await getShopCatalog(shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: products.length });
      setProducts((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load more products.'));
    } finally {
      setLoadingMore(false);
    }
  };

  // The cart may hold items from a different shop (one order = one shop).
  const cartIsElsewhere = Boolean(shop && cart.shop && cart.shop.id !== shop.id && cart.items.length > 0);

  // Before adding here: make this shop's cart current, asking first if
  // that would throw away items picked at another shop.
  const claimCart = () => {
    if (!cartIsElsewhere) return true;
    const ok = window.confirm(
      `Your cart has ${cart.items.length} item(s) from ${cart.shop.shop_name}. Clear it and start a new order at ${shop.shop_name}?`
    );
    if (ok) cart.switchShop(shop);
    return ok;
  };

  const handleAddProduct = (product) => {
    if (claimCart()) cart.addProduct(product);
  };

  const handleAddCustom = () => {
    if (!customName.trim() || !claimCart()) return;
    cart.addCustomItem(customName);
    setCustomName('');
  };

  const toggleVoiceOrder = async () => {
    setVoiceError('');
    if (!recorder.recording) {
      await recorder.start();
      return;
    }
    const blob = await recorder.stop();
    if (!blob) {
      setVoiceError("Didn't catch anything. Please try again.");
      return;
    }
    setVoiceBusy(true);
    try {
      const order = await createVoiceOrder(shop.id, blob);
      navigate(`/orders/${order.id}`);
    } catch (err) {
      // 502 = speech service unavailable, 413/415 = recording rejected
      setVoiceError(getErrorMessage(err, 'Could not place the voice order.'));
    } finally {
      setVoiceBusy(false);
    }
  };

  if (shopError) {
    return (
      <div className={styles.screen}>
        <TopBar title="Shop" onBack={() => navigate('/')} />
        <EmptyState Icon={IoStorefrontOutline} title="Shop not found" subtitle={shopError} />
      </div>
    );
  }
  if (!shop) return <LoadingView />;

  // Paused by the Kirana team: no ordering (the server refuses it too).
  if (shop.is_active === false) {
    return (
      <div className={styles.screen}>
        <TopBar title={shop.shop_name} onBack={() => navigate('/')} />
        <EmptyState
          Icon={IoStorefrontOutline}
          title={`${shop.shop_name} isn't taking orders right now`}
          subtitle="Please check back later, or order from another shop."
        />
      </div>
    );
  }

  // Steppers only reflect this shop's cart, never another shop's.
  const cartItemFor = (productId) => (cartIsElsewhere ? undefined : cart.items.find((i) => i.product_id === productId));
  const quantityOf = (productId) => cartItemFor(productId)?.quantity || 0;

  return (
    <div className={styles.screen}>
      <TopBar title={shop.shop_name} onBack={() => navigate('/')} />
      <div className={styles.content} style={{ paddingBottom: cart.itemCount ? 90 : 16 }}>
        {shop.address ? <p className={styles.meta}>{shop.address}</p> : null}
        {cartIsElsewhere ? (
          <p className={styles.info}>
            Your cart has items from {cart.shop.shop_name}. Adding items here will ask before starting a new cart.
          </p>
        ) : null}
        {cart.isFull && !cartIsElsewhere ? (
          <p className={styles.error}>Your cart has the maximum of 100 different items. Place this order first.</p>
        ) : null}

        <Card>
          <div className={styles.row}>
            <div className={styles.grow}>
              <p className={styles.title}>Order by voice</p>
              <p className={styles.meta}>
                {recorder.recording
                  ? 'Listening… say your list, then tap stop.'
                  : voiceBusy
                  ? 'Understanding your order…'
                  : 'e.g. "2 packets of Parle-G and 1 kg sugar"'}
              </p>
            </div>
            <button
              type="button"
              className={[styles.addBtn, recorder.recording ? styles.micActive : ''].join(' ')}
              onClick={toggleVoiceOrder}
              disabled={voiceBusy}
              aria-label={recorder.recording ? 'Stop and place order' : 'Start voice order'}
            >
              {recorder.recording ? <IoStopCircleOutline size={22} /> : <IoMicOutline size={22} />}
            </button>
          </div>
          {recorder.error || voiceError ? <p className={styles.error} style={{ marginTop: 8 }}>{recorder.error || voiceError}</p> : null}
        </Card>

        <input
          className={styles.search}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search products"
        />

        {loading ? (
          <LoadingView />
        ) : loadError && products.length === 0 ? (
          <LoadError message={loadError} onRetry={load} />
        ) : products.length === 0 ? (
          <EmptyState title={search ? 'No matching products' : 'No products listed yet'} subtitle="You can still add items by name below." />
        ) : (
          <>
            {products.map((product) => {
              const outOfStock = product.status === 'out_of_stock' || product.stock_quantity <= 0;
              const qty = quantityOf(product.id);
              const details = [product.brand_name, product.net_weight].filter(Boolean).join(' · ');
              return (
                <Card key={product.id}>
                  <div className={styles.row}>
                    {product.image_url ? (
                      <img src={resolveImageUrl(product.image_url)} alt="" className={styles.thumb} />
                    ) : null}
                    <div className={styles.grow}>
                      <p className={styles.title}>{product.product_name}</p>
                      {details ? <p className={styles.meta}>{details}</p> : null}
                      <p className={styles.price}>₹{Number(product.price).toFixed(2)}</p>
                      {outOfStock ? <p className={styles.error}>Out of stock</p> : null}
                    </div>
                    {qty > 0 ? (
                      <div className={styles.stepper}>
                        <button className={styles.stepBtn} onClick={() => cart.setQuantity(cartItemFor(product.id).key, qty - 1)}>−</button>
                        <span className={styles.qty}>{qty}</span>
                        <button className={styles.stepBtn} onClick={() => cart.setQuantity(cartItemFor(product.id).key, qty + 1)}>+</button>
                      </div>
                    ) : (
                      <button className={styles.addBtn} disabled={outOfStock || (cart.isFull && !cartIsElsewhere)} onClick={() => handleAddProduct(product)}>
                        Add
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}
            {loadError ? <p className={styles.error}>{loadError}</p> : null}
            {hasMore ? <Button title="Load more" variant="outline" onClick={loadMore} loading={loadingMore} /> : null}
          </>
        )}

        <p className={styles.sectionTitle}>Item not listed?</p>
        <div className={styles.row}>
          <input
            className={styles.search}
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddCustom()}
            placeholder="Type an item, e.g. 1 kg rice"
            maxLength={200}
          />
          <button className={styles.addBtn} onClick={handleAddCustom} disabled={!customName.trim()}>
            Add
          </button>
        </div>
      </div>

      {cart.itemCount > 0 ? (
        <button className={styles.cartBar} onClick={() => navigate('/cart')}>
          <span>
            {cart.itemCount} item{cart.itemCount !== 1 ? 's' : ''}
            {cartIsElsewhere ? ` from ${cart.shop.shop_name}` : ''}
          </span>
          <span>View cart →</span>
        </button>
      ) : null}
    </div>
  );
}
