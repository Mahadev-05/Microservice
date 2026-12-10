import { useEffect, useState } from "react";
import { Package, ShoppingBag, X } from "lucide-react";
import { api } from "../api/client";
import type { Category, Product } from "../types";

interface ProductModalProps {
  product: Product;
  categories: Category[];
  isAuthenticated: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
}

export function ProductModal({
  product,
  categories,
  isAuthenticated,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [detail, setDetail] = useState<Product>(product);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    if (isAuthenticated) {
      api
        .getProduct(product.id)
        .then((fresh) => {
          if (active && fresh) setDetail(fresh);
        })
        .catch(() => {
          // Fallback to list data
        });
    }
    return () => {
      active = false;
    };
  }, [product.id, isAuthenticated]);

  const categoryName = categories.find((c) => c.id === detail.category_id)?.name;
  const outOfStock = detail.stock_quantity !== undefined && detail.stock_quantity !== null && detail.stock_quantity <= 0;

  return (
    <div className="backdrop center" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <div>
            {categoryName && (
              <span className="badge" style={{ marginBottom: 6 }}>
                {categoryName}
              </span>
            )}
            <h2 className="section-title">{detail.name}</h2>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            aspectRatio: "16/10",
            borderRadius: 12,
            overflow: "hidden",
            background: "var(--surface-muted)",
            marginBottom: 16,
          }}
        >
          {detail.image_url ? (
            <img
              src={detail.image_url}
              alt={detail.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div className="product-placeholder">
              <Package size={32} />
              <span>No image provided</span>
            </div>
          )}
        </div>

        <p style={{ color: "var(--ink-muted)", lineHeight: 1.6, marginTop: 0 }}>
          {detail.description || "No product description available."}
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 0",
            borderTop: "1px solid var(--border)",
            borderBottom: "1px solid var(--border)",
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Price</div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>${detail.price.toFixed(2)}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>Stock</div>
            <div style={{ fontWeight: 600 }}>
              {detail.stock_quantity ?? "Available"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="qty-control">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              −
            </button>
            <span>{qty}</span>
            <button type="button" onClick={() => setQty((q) => q + 1)}>
              +
            </button>
          </div>
          <button
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={outOfStock}
            onClick={() => {
              onAddToCart(detail, qty);
              onClose();
            }}
          >
            <ShoppingBag size={16} />
            {outOfStock ? "Out of stock" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
