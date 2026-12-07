import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { IoSearchOutline, IoCartOutline, IoAddOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import LoadingView from '../../components/LoadingView';
import { getShopByQR } from '../../api/shops';
import { listCatalog } from '../../api/catalog';
import LoadError from '../../components/LoadError';
import { getErrorMessage } from '../../api/errors';
import { useCart } from '../../context/CartContext';
import { resolveImageUrl } from '../../config';
import styles from './Buyer.module.css';

export default function ShopCatalogScreen() {
  const { qrToken } = useParams();
  const navigate = useNavigate();
  const { shop, items, itemCount, startShoppingAt, addItem } = useCart();

  const [loadingShop, setLoadingShop] = useState(true);
  const [shopError, setShopError] = useState('');
  const [products, setProducts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const debounceRef = useRef(null);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput]);

  useEffect(() => {
    (async () => {
      setLoadingShop(true);
      setShopError('');
      try {
        const resolvedShop = await getShopByQR(qrToken);
        startShoppingAt(resolvedShop);
      } catch (err) {
        setShopError("Couldn't load this shop — the QR code may be invalid.");
      } finally {
        setLoadingShop(false);
      }
    })();
    // Deliberately only re-runs when the scanned token itself changes —
    // startShoppingAt is stable (useCallback) so this doesn't loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrToken]);

  const [loadError, setLoadError] = useState('');

  const loadProducts = useCallback(async () => {
    if (!shop) return;
    setLoadingProducts(true);
    setLoadError('');
    try {
      const data = await listCatalog(shop.id, { q: search || undefined, limit: 20, offset: 0 });
      setProducts(data.items);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load products.'));
    } finally {
      setLoadingProducts(false);
    }
  }, [shop, search]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const loadMore = async () => {
    try {
      const data = await listCatalog(shop.id, { q: search || undefined, limit: 20, offset: products.length });
      setProducts((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load more products.'));
    }
  };

  if (loadingShop) {
    return (
      <div className={styles.screen}>
        <TopBar title="Loading shop…" />
        <LoadingView />
      </div>
    );
  }

  if (shopError || !shop) {
    return (
      <div className={styles.screen}>
        <TopBar title="Shop" />
        <EmptyState title="Shop not found" subtitle={shopError} />
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <TopBar title={shop.shop_name} />

      <div className={styles.searchRow}>
        <IoSearchOutline size={18} color="var(--color-text-secondary)" />
        <input
          className={styles.searchInput}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search products"
        />
      </div>

      <div className={['screen-scroll', styles.list].join(' ')}>
        {loadingProducts ? (
          <LoadingView />
        ) : loadError && products.length === 0 ? (
          <LoadError message={loadError} onRetry={loadProducts} />
        ) : products.length === 0 ? (
          <EmptyState title={search ? 'No matching products' : 'This shop has no products listed yet'} />
        ) : (
          <>
            {products.map((product) => (
              <Card key={product.id} className={styles.productCard}>
                <div className={styles.productRow}>
                  {product.image_url ? (
                    <img src={resolveImageUrl(product.image_url)} alt="" className={styles.thumbnail} />
                  ) : (
                    <div className={styles.thumbnailPlaceholder} />
                  )}
                  <div className={styles.productInfo}>
                    <p className={styles.productName}>
                      {product.brand_name ? `${product.brand_name} ` : ''}
                      {product.product_name}
                    </p>
                    {product.net_weight ? <p className={styles.productWeight}>{product.net_weight}</p> : null}
                    <p className={styles.productPrice}>₹{Number(product.price).toFixed(2)}</p>
                  </div>
                  {product.status === 'out_of_stock' ? (
                    <Badge label="Out of Stock" variant="danger" />
                  ) : (
                    <button className={styles.addButton} onClick={() => addItem(product)} aria-label="Add to cart">
                      <IoAddOutline size={20} color="#fff" />
                    </button>
                  )}
                </div>
              </Card>
            ))}
            {hasMore && (
              <button className={styles.loadMoreLink} onClick={loadMore}>
                Load More
              </button>
            )}
          </>
        )}

        <button
          className={styles.customItemLink}
          onClick={() => navigate('/cart', { state: { promptCustomItem: true } })}
        >
          Can't find an item? Add it by name
        </button>
      </div>

      {itemCount > 0 && (
        <button className={styles.cartFab} onClick={() => navigate('/cart')}>
          <IoCartOutline size={20} color="#fff" />
          <span>
            {itemCount} item{itemCount !== 1 ? 's' : ''} — View Cart
          </span>
        </button>
      )}
    </div>
  );
}
