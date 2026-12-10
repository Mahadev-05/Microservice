import { useCallback, useEffect, useState } from "react";
import {
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  User as UserIcon,
} from "lucide-react";
import { api, getStoredToken, setStoredToken } from "./api/client";
import type { CartItem, Category, Order, PageView, Product, User } from "./types";
import { AuthModal } from "./components/AuthModal";
import { ProductModal } from "./components/ProductModal";
import { CartDrawer } from "./components/CartDrawer";
import { OrdersView } from "./components/OrdersView";
import { AdminView } from "./components/AdminView";
import { AccountView } from "./components/AccountView";

const LEGACY_CART_STORAGE_KEY = "atelier_cart";

function cartKeyForUser(userId: string): string {
  return `atelier_cart_${userId}`;
}

function loadUserCart(userId: string): CartItem[] {
  try {
    const raw = localStorage.getItem(cartKeyForUser(userId));
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [view, setView] = useState<PageView>("shop");
  const [gatewayOnline, setGatewayOnline] = useState<boolean | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "relevance">(
    "newest"
  );
  const [page, setPage] = useState(1);

  // Overlays
  const [showAuth, setShowAuth] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
  }, []);

  useEffect(() => {
    if (!user) return;
    localStorage.setItem(cartKeyForUser(user.id), JSON.stringify(cart));
  }, [cart, user]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setCatalogError(null);
    try {
      const data = await api.listProducts({
        page,
        size: 12,
        search: search || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        min_price: minPrice ? Number(minPrice) : undefined,
        max_price: maxPrice ? Number(maxPrice) : undefined,
        sort_by: sortBy,
      });
      setProducts(data);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : "Could not load products from API Gateway"
      );
    } finally {
      setLoadingProducts(false);
    }
  }, [page, search, categoryId, minPrice, maxPrice, sortBy]);

  const loadProtectedData = useCallback(async () => {
    if (!getStoredToken()) {
      setUser(null);
      setCart([]);
      setShowCart(false);
      setCategories([]);
      setOrders([]);
      return;
    }
    try {
      const me = await api.getMe();
      setUser(me);
      setCart(loadUserCart(me.id));
      const [cats, myOrders] = await Promise.all([
        api.listCategories().catch(() => [] as Category[]),
        api.listMyOrders().catch(() => [] as Order[]),
      ]);
      setCategories(cats);
      setOrders(myOrders);
    } catch {
      setStoredToken(null);
      setUser(null);
      setCart([]);
      setShowCart(false);
      setCategories([]);
      setOrders([]);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    if (!getStoredToken()) return;
    setLoadingOrders(true);
    try {
      const data = await api.listMyOrders();
      setOrders(data);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith("#access_token=")) {
      const token = new URLSearchParams(hash.slice(1)).get("access_token");
      if (token) {
        setStoredToken(token);
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        notify("Signed in with Google.");
      }
    }
    api
      .checkGatewayHealth()
      .then(() => setGatewayOnline(true))
      .catch(() => setGatewayOnline(false));
    loadProtectedData();
  }, [loadProtectedData, notify]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadProducts(), loadProtectedData()]);
  }, [loadProducts, loadProtectedData]);

  const handleAddToCart = (product: Product, qty = 1) => {
    if (!user) {
      setShowAuth(true);
      notify("Please sign in to add items to your cart.");
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    notify(`Added ${product.name} to cart.`);
  };

  const handleUpdateQty = (productId: string, qty: number) => {
    if (!user) return;
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i))
    );
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setCart([]);
    setShowCart(false);
    setSelectedProduct(null);
    setOrders([]);
    setCategories([]);
    setView("shop");
    notify("Signed out.");
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const canAdmin = user?.role === "admin" || user?.role === "owner";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" onClick={() => setView("shop")}>
            <span className="brand-name">Atelier Market</span>
            <span className="brand-tag">Microservice Store</span>
          </div>

          <nav className="nav-tabs">
            <button
              className={`nav-btn ${view === "shop" ? "active" : ""}`}
              onClick={() => setView("shop")}
            >
              <Store size={15} /> Storefront
            </button>
            {user && (
              <button
                className={`nav-btn ${view === "orders" ? "active" : ""}`}
                onClick={() => {
                  setView("orders");
                  loadOrders();
                }}
              >
                <Package size={15} /> Orders
              </button>
            )}
            {canAdmin && (
              <button
                className={`nav-btn ${view === "admin" ? "active" : ""}`}
                onClick={() => setView("admin")}
              >
                <SlidersHorizontal size={15} /> Admin
              </button>
            )}
            {user && (
              <button
                className={`nav-btn ${view === "account" ? "active" : ""}`}
                onClick={() => setView("account")}
              >
                <UserIcon size={15} /> {user.username}
              </button>
            )}
          </nav>

          <div className="topbar-actions">
            <span className="status-pill" title="API Gateway (:8000) status">
              <span className={`status-dot ${gatewayOnline === false ? "offline" : ""}`} />
              {gatewayOnline === null
                ? "Checking..."
                : gatewayOnline
                ? "Gateway Online"
                : "Gateway Offline"}
            </span>

            {user && (
              <button className="btn btn-sm" onClick={() => setShowCart(true)}>
                <ShoppingCart size={15} />
                Cart
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </button>
            )}

            {!user && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowAuth(true)}>
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {view === "shop" && (
          <>
            <section className="hero">
              <div>
                <div className="hero-eyebrow">Connected Microservices Architecture</div>
                <h1 className="hero-title">Curated Goods, Real-Time Inventory</h1>
                <p className="hero-sub">
                  Powered by API Gateway, Auth Service, Product Catalog, Atomic Order Reservation,
                  and RabbitMQ Notifications.
                </p>
              </div>
              <div className="hero-metrics">
                <div className="metric-box">
                  <div className="metric-label">Catalog Items</div>
                  <div className="metric-value">{products.length}</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">Account</div>
                  <div className="metric-value">{user ? user.role.toUpperCase() : "Guest"}</div>
                </div>
              </div>
            </section>

            <section className="toolbar">
              <div className="search-wrap">
                <Search size={16} />
                <input
                  className="input"
                  value={search}
                  onChange={(e) => {
                    setPage(1);
                    setSearch(e.target.value);
                  }}
                  placeholder="Search products by name..."
                />
              </div>

              <select
                className="select"
                value={categoryId}
                onChange={(e) => {
                  setPage(1);
                  setCategoryId(e.target.value);
                }}
              >
                <option value="">All Categories</option>
                {categories
                  .filter((c) => !c.is_archived)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>

              <input
                className="input"
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => {
                  setPage(1);
                  setMinPrice(e.target.value);
                }}
                placeholder="Min $"
              />

              <input
                className="input"
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setPage(1);
                  setMaxPrice(e.target.value);
                }}
                placeholder="Max $"
              />

              <select
                className="select"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as "newest" | "price_asc" | "price_desc" | "relevance"
                  )
                }
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="relevance">Relevance</option>
              </select>

              <button
                className="btn btn-sm"
                onClick={() => {
                  setSearch("");
                  setCategoryId("");
                  setMinPrice("");
                  setMaxPrice("");
                  setSortBy("newest");
                  setPage(1);
                }}
              >
                Reset
              </button>
            </section>

            {catalogError && (
              <div className="alert error" style={{ marginBottom: 20 }}>
                {catalogError} — Make sure API Gateway (:8000) and Product Service (:8002) are
                running.
              </div>
            )}

            {loadingProducts ? (
              <div className="panel empty-state">Loading catalog...</div>
            ) : products.length === 0 ? (
              <div className="panel empty-state">
                <Package size={40} style={{ opacity: 0.4, marginBottom: 8 }} />
                <div>
                  No products found.{" "}
                  {canAdmin
                    ? "Open the Admin Console to create categories and products."
                    : "Try adjusting your filters or sign in as an admin to add products."}
                </div>
              </div>
            ) : (
              <div className="product-grid">
                {products.map((product) => {
                  const stock = product.stock_quantity;
                  const out = stock !== undefined && stock !== null && stock <= 0;
                  const low = stock !== undefined && stock !== null && stock > 0 && stock <= 5;
                  return (
                    <article className="product-card" key={product.id}>
                      <div
                        className="product-media"
                        onClick={() => setSelectedProduct(product)}
                      >
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} />
                        ) : (
                          <div className="product-placeholder">
                            <Package size={28} />
                            <span>No preview image</span>
                          </div>
                        )}
                        {stock !== undefined && stock !== null && (
                          <span className={`stock-chip ${out ? "out" : low ? "low" : ""}`}>
                            {out ? "Out of stock" : `${stock} in stock`}
                          </span>
                        )}
                      </div>
                      <div className="product-body">
                        <h3
                          className="product-title"
                          onClick={() => setSelectedProduct(product)}
                        >
                          {product.name}
                        </h3>
                        <p className="product-desc">
                          {product.description || "Click to view full product details."}
                        </p>
                        <div className="product-footer">
                          <span className="price">${product.price.toFixed(2)}</span>
                          <button
                            className="btn btn-primary btn-sm"
                            disabled={out}
                            onClick={() => handleAddToCart(product, 1)}
                          >
                            <ShoppingBag size={14} />
                            {out ? "Sold out" : "Add"}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="pagination">
              <button
                className="btn btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: 13, color: "var(--ink-muted)" }}>Page {page}</span>
              <button
                className="btn btn-sm"
                disabled={products.length < 12}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}

        {view === "orders" && user && (
          <OrdersView
            orders={orders}
            products={products}
            loading={loadingOrders}
            onRefresh={refreshAll}
            notify={notify}
          />
        )}

        {view === "admin" && canAdmin && user && (
          <AdminView
            user={user}
            products={products}
            categories={categories}
            onRefreshCatalog={refreshAll}
            notify={notify}
          />
        )}

        {view === "account" && user && <AccountView user={user} onLogout={handleLogout} />}
      </main>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuthenticated={refreshAll}
          notify={notify}
        />
      )}

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          categories={categories}
          isAuthenticated={Boolean(user)}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {showCart && user && (
        <CartDrawer
          items={cart}
          user={user}
          onClose={() => setShowCart(false)}
          onUpdateQty={handleUpdateQty}
          onRemove={(id) => setCart((prev) => prev.filter((i) => i.product.id !== id))}
          onClear={() => setCart([])}
          onOpenAuth={() => setShowAuth(true)}
          onOrderCreated={async () => {
            await refreshAll();
            setView("orders");
          }}
          notify={notify}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
