import React, { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { IoCameraOutline } from 'react-icons/io5';
import TopBar from '../../components/TopBar';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { extractLabel, createProduct, createProductOnTheFly, updateProduct, createProspectProduct } from '../../api/catalog';
import { useAuth } from '../../context/AuthContext';
import { resolveImageUrl } from '../../config';
import styles from './Catalog.module.css';
import { getErrorMessage } from '../../api/errors';

export default function AddProductScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isPreview, shop } = useAuth();
  const { shopId, orderItemId, prefillName, returnTo, editingProduct } = location.state || {};
  const targetId = shopId || shop?.id;
  const isOnTheFly = !!orderItemId;
  const isEditing = !!editingProduct;

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const [imagePreview, setImagePreview] = useState(null);
  const [imageUrl, setImageUrl] = useState(editingProduct?.image_url || null);
  const [extracting, setExtracting] = useState(false);
  const [brandName, setBrandName] = useState(editingProduct?.brand_name || '');
  const [productName, setProductName] = useState(editingProduct?.product_name || prefillName || '');
  const [netWeight, setNetWeight] = useState(editingProduct?.net_weight || '');
  const [price, setPrice] = useState(editingProduct ? String(editingProduct.price) : '');
  const [stockQuantity, setStockQuantity] = useState(editingProduct ? String(editingProduct.stock_quantity) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImagePreview(URL.createObjectURL(file));
    setExtracting(true);
    setError('');
    try {
      const extracted = await extractLabel(file);
      setBrandName(extracted.brand_name || '');
      if (extracted.product_name) setProductName(extracted.product_name);
      setNetWeight(extracted.net_weight || '');
      setImageUrl(extracted.image_url || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not read the label') + ' — enter the product details manually below.');
    } finally {
      setExtracting(false);
    }
    event.target.value = ''; // allow re-selecting the same file later
  };

  const handleSave = async () => {
    setError('');
    if (!productName.trim()) {
      setError('Product name is required');
      return;
    }
    const parsedPrice = parseFloat(price);
    if (!parsedPrice || parsedPrice <= 0) {
      setError('Enter a valid price');
      return;
    }
    const parsedStock = parseInt(stockQuantity, 10);

    setSaving(true);
    try {
      if (isEditing) {
        await updateProduct(editingProduct.id, {
          price: parsedPrice,
          stock_quantity: Number.isFinite(parsedStock) ? parsedStock : 0,
        });
      } else if (isOnTheFly) {
        await createProductOnTheFly(targetId, {
          brand_name: brandName.trim() || null,
          product_name: productName.trim(),
          net_weight: netWeight.trim() || null,
          price: parsedPrice,
          stock_quantity: 0,
          image_url: imageUrl,
          order_item_id: orderItemId,
        });
      } else if (isPreview) {
        await createProspectProduct(shop?.prospect_id || targetId, {
          brand_name: brandName.trim() || null,
          product_name: productName.trim(),
          net_weight: netWeight.trim() || null,
          price: parsedPrice,
          stock_quantity: Number.isFinite(parsedStock) ? parsedStock : 0,
          image_url: imageUrl,
        });
      } else {
        await createProduct(targetId, {
          brand_name: brandName.trim() || null,
          product_name: productName.trim(),
          net_weight: netWeight.trim() || null,
          price: parsedPrice,
          stock_quantity: Number.isFinite(parsedStock) ? parsedStock : 0,
          image_url: imageUrl,
        });
      }
      navigate(returnTo || '/catalog');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save product. Please try again.'));
    } finally {
      setSaving(false);
    }
  };


  return (
    <div className={styles.screen}>
      <TopBar title={isEditing ? 'Edit Product' : 'Add Product'} onBack={() => navigate(-1)} />
      <div className={['screen-scroll', styles.addContent].join(' ')}>
        {isOnTheFly && (
          <Card className={styles.infoCard}>
            <p className={styles.infoText}>
              This will add the item to your catalog and mark it Available on the order in one step.
            </p>
          </Card>
        )}

        {isEditing ? (
          editingProduct.image_url && (
            <div className={styles.photoSection}>
              <img src={resolveImageUrl(editingProduct.image_url)} alt={editingProduct.product_name} className={styles.preview} />
            </div>
          )
        ) : (
          <div className={styles.photoSection}>
            {imagePreview ? (
              <img src={imagePreview} alt="Product" className={styles.preview} />
            ) : (
              <div className={styles.photoPlaceholder}>
                <IoCameraOutline size={36} color="var(--color-muted)" />
              </div>
            )}

            <div className={styles.photoButtons}>
              <Button title="Take Photo" onClick={() => cameraInputRef.current?.click()} variant="outline" loading={extracting} />
              <Button title="Choose Photo" onClick={() => galleryInputRef.current?.click()} variant="outline" loading={extracting} />
            </div>
            {extracting && <p className={styles.extractingText}>Reading the label…</p>}

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className={styles.hiddenInput}
              onChange={handleFileSelected}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className={styles.hiddenInput}
              onChange={handleFileSelected}
            />
          </div>
        )}

        <Input label="Brand name (optional)" value={brandName} onChange={setBrandName} placeholder="Tata" disabled={isEditing} />
        <Input label="Product name" value={productName} onChange={setProductName} placeholder="Salt" disabled={isEditing} />
        <Input
          label="Net weight / volume (optional)"
          value={netWeight}
          onChange={setNetWeight}
          placeholder="1kg"
          disabled={isEditing}
        />
        <Input label="Selling price (₹)" value={price} onChange={setPrice} placeholder="25" inputMode="decimal" />
        {!isOnTheFly && (
          <Input label="Stock quantity" value={stockQuantity} onChange={setStockQuantity} placeholder="50" inputMode="numeric" />
        )}

        {error ? <p className={styles.errorText}>{error}</p> : null}

        <Button
          title={isEditing ? 'Save Changes' : isOnTheFly ? 'Add & Mark Available' : 'Save Product'}
          onClick={handleSave}
          loading={saving}
        />
      </div>
    </div>
  );
}
