import React from 'react';
import EmptyState from './EmptyState';
import Button from './Button';

// Shown instead of an empty list when loading failed, so a network or
// server problem isn't mistaken for "you have no orders/sales/products".
export default function LoadError({ message, onRetry }) {
  return (
    <div>
      <EmptyState title="Couldn't load this" subtitle={message} />
      {onRetry ? (
        <div style={{ padding: '0 16px' }}>
          <Button title="Try again" onClick={onRetry} variant="outline" />
        </div>
      ) : null}
    </div>
  );
}
