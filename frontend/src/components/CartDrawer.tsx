import { useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { api } from "../api/client";
import type { CartItem, User } from "../types";

interface CartDrawerProps {
  items: CartItem[];
  user: User | null;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onOpenAuth: () => void;
  onOrderCreated: () => Promise<void>;
  notify: (msg: string) => void;
}

export function CartDrawer({
  items,
  user,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onOpenAuth,
  onOrderCreated,
  notify,
}: CartDrawerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleCheckout = async () => {
    if (!user) {
      onClose();
      onOpenAuth();
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await api.createOrder(
        items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
          price_at_purchase: i.product.price,
        }))
      );
      onClear();
      await onOrderCreated();
      notify("Order placed and inventory reserved!");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ShoppingBag size={18} />
            <strong>Your Cart ({items.reduce((s, i) => s + i.quantity, 0)})</strong>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close cart">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          {error && <div className="alert error">{error}</div>}
          {items.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={36} style={{ opacity: 0.4, marginBottom: 8 }} />
              <div>Your cart is empty.</div>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div className="cart-row" key={product.id}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>{product.name}</div>
                  <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                    ${product.price.toFixed(2)} each
                  </div>
                </div>
                <div className="qty-control">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product.id, quantity - 1)}
                    aria-label="Decrease"
                  >
                    <Minus size={12} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product.id, quantity + 1)}
                    aria-label="Increase"
                  >
                    <Plus size={12} />
                  </button>
                </div>
                <button
                  className="btn btn-sm"
                  onClick={() => onRemove(product.id)}
                  aria-label="Remove item"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 14,
                fontSize: 16,
                fontWeight: 700,
              }}
            >
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" onClick={onClear} disabled={submitting}>
                Clear
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={submitting}
                onClick={handleCheckout}
              >
                {submitting
                  ? "Reserving stock..."
                  : user
                  ? "Place Order"
                  : "Sign in to Checkout"}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
