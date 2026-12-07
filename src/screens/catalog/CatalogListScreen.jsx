import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoCubeOutline, IoAddOutline, IoSearchOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingView from '../../components/LoadingView';
import { listCatalog, listProspectCatalog } from '../../api/catalog';
import LoadError from '../../components/LoadError';
import { getErrorMessage } from '../../api/errors';
import { useAuth } from '../../context/AuthContext';
import { resolveImageUrl } from '../../config';
import styles from './Catalog.module.css';

const PAGE_SIZE = 20;

// The stored status isn't re-derived when stock is set at creation
// (on-the-fly products start at 0), so the count decides too.
const isOutOfStock = (item) => item.status === 'out_of_stock' || Number(item.stock_quantity) <= 0;

export default function CatalogListScreen() {
  const navigate = useNavigate();
  const { shop, isPreview } = useAuth();
  const [loadError, setLoadError] = useState('');
  const [products, setProducts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const debounceRef = useRef(null);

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
      const data = isPreview
        ? await listProspectCatalog(shop.prospect_id || shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: 0 })
        : await listCatalog(shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: 0 });
      setProducts(data.items);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load your catalog.'));
    } finally {
      setLoading(false);
    }
  }, [shop, isPreview, search]);

  const loadMore = async () => {
    if (!shop) return;
    setLoadingMore(true);
    try {
      const data = isPreview
        ? await listProspectCatalog(shop.prospect_id || shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: products.length })
        : await listCatalog(shop.id, { q: search || undefined, limit: PAGE_SIZE, offset: products.length });
      setProducts((prev) => [...prev, ...data.items]);
      setHasMore(data.has_more);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load more products.'));
    } finally {
      setLoadingMore(false);
    }
  };


  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className={styles.screen}>
      <TopBar title="Catalog" />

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
        {loading ? (
          <LoadingView />
        ) : loadError && products.length === 0 ? (
          <LoadError message={loadError} onRetry={load} />
        ) : products.length === 0 ? (
          <EmptyState
            Icon={IoCubeOutline}
            title={search ? 'No matching products' : 'No products yet'}
            subtitle={search ? 'Try a different search.' : 'Tap the + button to add your first product with a photo.'}
          />
        ) : (
          <>
            {products.map((item) => (
              <Card
                key={item.id}
                className={styles.productCard}
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  navigate('/catalog/add', {
                    state: { shopId: shop?.id, editingProduct: item, returnTo: '/catalog' },
                  })
                }
              >
                <div className={styles.productRow}>
                  {item.image_url ? (
                    <img src={resolveImageUrl(item.image_url)} alt="" className={styles.thumbnail} />
                  ) : (
                    <div className={styles.thumbnailPlaceholder} />
                  )}
                  <div className={styles.productInfo}>
                    <p className={styles.productName}>
                      {item.brand_name ? `${item.brand_name} ` : ''}
                      {item.product_name}
                    </p>
                    {item.net_weight ? <p className={styles.productWeight}>{item.net_weight}</p> : null}
                    <p className={styles.productPrice}>₹{Number(item.price).toFixed(2)}</p>
                  </div>
                  <div className={styles.productMeta}>
                    <Badge
                      label={isOutOfStock(item) ? 'Out of Stock' : 'In Stock'}
                      variant={isOutOfStock(item) ? 'danger' : 'success'}
                    />
                    <p className={styles.stockText}>{item.stock_quantity} in stock</p>
                  </div>
                </div>
              </Card>
            ))}
            {hasMore && <Button title="Load More" onClick={loadMore} loading={loadingMore} variant="outline" />}
          </>
        )}
      </div>

      <button className={styles.fab} onClick={() => navigate('/catalog/add', { state: { shopId: shop?.id } })} aria-label="Add product">
        <IoAddOutline size={28} color="#fff" />
      </button>
    </div>
  );
}
