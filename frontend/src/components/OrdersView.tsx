import { useState } from "react";
import { RefreshCw, XCircle, PackageCheck } from "lucide-react";
import { api } from "../api/client";
import type { Order, Product } from "../types";

interface OrdersViewProps {
  orders: Order[];
  products: Product[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

export function OrdersView({
  orders,
  products,
  loading,
  onRefresh,
  notify,
}: OrdersViewProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const productName = (id: string) =>
    products.find((p) => p.id === id)?.name ?? `Product ${id.slice(0, 8)}`;

  const handleCancel = async (orderId: string) => {
    setError(null);
    setCancellingId(orderId);
    try {
      await api.cancelOrder(orderId);
      await onRefresh();
      notify("Order cancelled and stock released.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel order");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="section-title">My Orders</h1>
          <p style={{ margin: "4px 0 0", color: "var(--ink-muted)", fontSize: 14 }}>
            Track order status and cancel confirmed orders to release inventory.
          </p>
        </div>
        <button className="btn" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={15} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="alert error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="panel empty-state">
          <PackageCheck size={40} style={{ opacity: 0.4, marginBottom: 10 }} />
          <div>No orders found yet. Add items from the storefront to place your first order.</div>
        </div>
      ) : (
        orders.map((order) => (
          <div className="panel" key={order.id}>
            <div className="panel-header" style={{ marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                  Order #{order.id}
                </div>
                <div style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 2 }}>
                  Placed {new Date(order.created_at).toLocaleString()}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className={`badge ${order.status}`}>{order.status}</span>
                <strong>${Number(order.total_amount).toFixed(2)}</strong>
                {order.status !== "CANCELLED" && order.status !== "FAILED" && (
                  <button
                    className="btn btn-danger btn-sm"
                    disabled={cancellingId === order.id}
                    onClick={() => handleCancel(order.id)}
                  >
                    <XCircle size={14} />
                    {cancellingId === order.id ? "Cancelling..." : "Cancel Order"}
                  </button>
                )}
              </div>
            </div>

            {order.items && order.items.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td>{productName(item.product_id)}</td>
                        <td>{item.quantity}</td>
                        <td>${Number(item.price_at_purchase).toFixed(2)}</td>
                        <td>
                          $
                          {(
                            Number(item.price_at_purchase) * Number(item.quantity)
                          ).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
