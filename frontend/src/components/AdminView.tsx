import { useState, type FormEvent } from "react";
import { Archive, FolderPlus, Plus, Shield, TrendingDown, TrendingUp } from "lucide-react";
import { api } from "../api/client";
import type { Category, Product, User } from "../types";

interface AdminViewProps {
  user: User;
  products: Product[];
  categories: Category[];
  onRefreshCatalog: () => Promise<void>;
  notify: (msg: string) => void;
}

export function AdminView({
  user,
  products,
  categories,
  onRefreshCatalog,
  notify,
}: AdminViewProps) {
  const [tab, setTab] = useState<"products" | "categories" | "roles">("products");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Create Product Form
  const [prodName, setProdName] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodPrice, setProdPrice] = useState("49");
  const [prodStock, setProdStock] = useState("25");
  const [prodCatId, setProdCatId] = useState<string>(
    categories[0]?.id ? String(categories[0].id) : ""
  );
  const [prodImage, setProdImage] = useState("");

  // Edit Product Form
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editDesc, setEditDesc] = useState("");

  // Create Category Form
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  // Owner user role control
  const [targetUserId, setTargetUserId] = useState("");

  const activeCategories = categories.filter((c) => !c.is_archived);

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const chosenCat = prodCatId || (activeCategories[0]?.id ? String(activeCategories[0].id) : "");
    if (!chosenCat) {
      setError("Create a category first before adding products.");
      return;
    }
    setBusy(true);
    try {
      await api.createProducts([
        {
          name: prodName.trim(),
          description: prodDesc.trim() || "No description provided",
          price: Number(prodPrice),
          category_id: Number(chosenCat),
          stock_quantity: Number(prodStock),
          image_url: prodImage.trim(),
        },
      ]);
      setProdName("");
      setProdDesc("");
      setProdImage("");
      await onRefreshCatalog();
      notify("Product created.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (productId: string) => {
    setError(null);
    setBusy(true);
    try {
      await api.updateProduct(productId, {
        price: editPrice ? Number(editPrice) : undefined,
        description: editDesc || undefined,
      });
      setEditingProductId(null);
      await onRefreshCatalog();
      notify("Product updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update product");
    } finally {
      setBusy(false);
    }
  };

  const handleStockDelta = async (productId: string, delta: number) => {
    setError(null);
    setBusy(true);
    try {
      if (delta > 0) {
        await api.increaseStock(productId, delta);
      } else {
        await api.decreaseStock(productId, Math.abs(delta));
      }
      await onRefreshCatalog();
      notify(`Stock updated (${delta > 0 ? `+${delta}` : delta}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stock update failed");
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveProduct = async (productId: string) => {
    setError(null);
    setBusy(true);
    try {
      await api.archiveProduct(productId);
      await onRefreshCatalog();
      notify("Product archived.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Archive failed");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const created = await api.createCategory(catName.trim(), catDesc.trim());
      setCatName("");
      setCatDesc("");
      setProdCatId(String(created.id));
      await onRefreshCatalog();
      notify("Category created.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category");
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveCategory = async (id: number) => {
    setError(null);
    setBusy(true);
    try {
      await api.archiveCategory(id);
      await onRefreshCatalog();
      notify("Category archived.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive category");
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (action: "promote" | "demote") => {
    if (!targetUserId.trim()) return;
    setError(null);
    setBusy(true);
    try {
      if (action === "promote") {
        await api.promoteUser(targetUserId.trim());
        notify("User promoted to admin.");
      } else {
        await api.demoteUser(targetUserId.trim());
        notify("Admin demoted to user.");
      }
      setTargetUserId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Role change failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="panel-header">
        <div>
          <h1 className="section-title">Admin Console</h1>
          <p style={{ margin: "4px 0 0", color: "var(--ink-muted)", fontSize: 14 }}>
            Manage catalog inventory, categories, and role permissions ({user.role}).
          </p>
        </div>
        <div className="nav-tabs">
          <button
            className={`nav-btn ${tab === "products" ? "active" : ""}`}
            onClick={() => setTab("products")}
          >
            Products
          </button>
          <button
            className={`nav-btn ${tab === "categories" ? "active" : ""}`}
            onClick={() => setTab("categories")}
          >
            Categories
          </button>
          {user.role === "owner" && (
            <button
              className={`nav-btn ${tab === "roles" ? "active" : ""}`}
              onClick={() => setTab("roles")}
            >
              User Roles
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {tab === "products" && (
        <>
          <div className="panel">
            <h3 className="sub-heading">Create Product</h3>
            <form className="grid-3" onSubmit={handleCreateProduct}>
              <div>
                <label className="field-label">Name</label>
                <input
                  className="input"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Ceramic Pour-Over Set"
                />
              </div>
              <div>
                <label className="field-label">Category</label>
                <select
                  className="select"
                  value={prodCatId || (activeCategories[0]?.id ?? "")}
                  onChange={(e) => setProdCatId(e.target.value)}
                >
                  {activeCategories.length === 0 ? (
                    <option value="">Create a category first</option>
                  ) : (
                    activeCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="field-label">Price (integer USD)</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  required
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Initial Stock</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  required
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Image URL</label>
                <input
                  className="input"
                  value={prodImage}
                  onChange={(e) => setProdImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
              <div>
                <label className="field-label">Description</label>
                <input
                  className="input"
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Handcrafted stoneware dripper..."
                />
              </div>
              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  <Plus size={15} /> Create Product
                </button>
              </div>
            </form>
          </div>

          <div className="panel table-wrap">
            <h3 className="sub-heading">Inventory ({products.length})</h3>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      {editingProductId === p.id && (
                        <input
                          className="input"
                          style={{ marginTop: 6 }}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          placeholder="Updated description"
                        />
                      )}
                    </td>
                    <td>
                      {editingProductId === p.id ? (
                        <input
                          className="input"
                          type="number"
                          min={1}
                          style={{ width: 90 }}
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                        />
                      ) : (
                        `$${p.price.toFixed(2)}`
                      )}
                    </td>
                    <td>{p.stock_quantity ?? "—"}</td>
                    <td>
                      <span className={`badge ${p.is_active === false ? "archived" : "active"}`}>
                        {p.is_active === false ? "Archived" : "Active"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          className="btn btn-sm"
                          disabled={busy}
                          onClick={() => handleStockDelta(p.id, 5)}
                          title="Increase stock by 5"
                        >
                          <TrendingUp size={13} /> +5
                        </button>
                        <button
                          className="btn btn-sm"
                          disabled={busy}
                          onClick={() => handleStockDelta(p.id, -1)}
                          title="Decrease stock by 1"
                        >
                          <TrendingDown size={13} /> -1
                        </button>
                        {editingProductId === p.id ? (
                          <button
                            className="btn btn-primary btn-sm"
                            disabled={busy}
                            onClick={() => handleSaveEdit(p.id)}
                          >
                            Save
                          </button>
                        ) : (
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              setEditingProductId(p.id);
                              setEditPrice(String(p.price));
                              setEditDesc(p.description ?? "");
                            }}
                          >
                            Edit
                          </button>
                        )}
                        {p.is_active !== false && (
                          <button
                            className="btn btn-danger btn-sm"
                            disabled={busy}
                            onClick={() => handleArchiveProduct(p.id)}
                          >
                            <Archive size={13} /> Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "categories" && (
        <>
          <div className="panel">
            <h3 className="sub-heading">Create Category</h3>
            <form className="grid-3" onSubmit={handleCreateCategory}>
              <div>
                <label className="field-label">Category Name</label>
                <input
                  className="input"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Home & Kitchen"
                />
              </div>
              <div>
                <label className="field-label">Description</label>
                <input
                  className="input"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Curated goods for daily living"
                />
              </div>
              <div style={{ display: "flex", alignItems: "flex-end" }}>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  <FolderPlus size={15} /> Add Category
                </button>
              </div>
            </form>
          </div>

          <div className="panel table-wrap">
            <h3 className="sub-heading">Categories ({categories.length})</h3>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.description || "—"}</td>
                    <td>
                      <span className={`badge ${c.is_archived ? "archived" : "active"}`}>
                        {c.is_archived ? "Archived" : "Active"}
                      </span>
                    </td>
                    <td>
                      {!c.is_archived && (
                        <button
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() => handleArchiveCategory(c.id)}
                        >
                          <Archive size={13} /> Archive
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "roles" && user.role === "owner" && (
        <div className="panel" style={{ maxWidth: 560 }}>
          <h3 className="sub-heading" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Shield size={18} /> Promote / Demote User (Owner Only)
          </h3>
          <div className="form-stack">
            <div>
              <label className="field-label">Target User UUID</label>
              <input
                className="input"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                className="btn btn-primary"
                disabled={busy || !targetUserId.trim()}
                onClick={() => handleRoleChange("promote")}
              >
                Promote to Admin
              </button>
              <button
                className="btn btn-danger"
                disabled={busy || !targetUserId.trim()}
                onClick={() => handleRoleChange("demote")}
              >
                Demote to User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
