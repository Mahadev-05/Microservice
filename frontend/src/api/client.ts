import type {
  Category,
  Order,
  Product,
  ProductCreateInput,
  ProductUpdateInput,
  RegisterResponse,
  TokenResponse,
  User,
} from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const TOKEN_STORAGE_KEY = "atelier_access_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function parseErrorMessage(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return `Request failed (${res.status})`;
  try {
    const json = JSON.parse(text);
    if (typeof json.detail === "string") return json.detail;
    if (Array.isArray(json.detail)) {
      return json.detail
        .map((d: { msg?: string; loc?: unknown[] }) => d.msg ?? JSON.stringify(d))
        .join("; ");
    }
    if (typeof json.message === "string") return json.message;
    return text;
  } catch {
    return text;
  }
}

let refreshInFlight: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/refresh-tokens`, {
        method: "GET",
        credentials: "include",
      });
      if (!res.ok) return null;
      const data: TokenResponse = await res.json();
      setStoredToken(data.access_token);
      return data.access_token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  { auth = true, retryOn401 = true }: { auth?: boolean; retryOn401?: boolean } = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && auth && retryOn401) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return request<T>(path, options, { auth, retryOn401: false });
    }
    setStoredToken(null);
  }

  if (!res.ok) {
    throw new ApiError(res.status, await parseErrorMessage(res));
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export const api = {
  // Gateway health
  checkGatewayHealth: () =>
    request<{ status: string }>("/api/health", { method: "GET" }, { auth: false }),

  // Auth
  login: async (email: string, password: string): Promise<TokenResponse> => {
    const data = await request<TokenResponse>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      { auth: false }
    );
    setStoredToken(data.access_token);
    return data;
  },

  register: (email: string, username: string, password: string) =>
    request<RegisterResponse>(
      "/api/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ email, username, password }),
      },
      { auth: false }
    ),

  verifyEmail: async (token: string): Promise<void> => {
    const res = await fetch(
      `${API_BASE}/api/auth/verify-email?token=${encodeURIComponent(token)}`,
      {
        method: "GET",
        redirect: "manual",
      }
    );
    // verify-email returns a 307 redirect on success (type === "opaqueredirect" or 3xx)
    if (res.type === "opaqueredirect" || (res.status >= 200 && res.status < 400)) {
      return;
    }
    throw new ApiError(res.status, await parseErrorMessage(res));
  },

  forgotPassword: (email: string) =>
    request<{ message: string; reset_token?: string }>(
      "/api/auth/forgot-password",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      },
      { auth: false }
    ),

  resetPassword: (tokenId: string, newPassword: string, confirmPassword: string) =>
    request<{ message: string }>(
      `/api/auth/${encodeURIComponent(tokenId)}/reset-password`,
      {
        method: "POST",
        body: JSON.stringify({
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      },
      { auth: false }
    ),

  getMe: () => request<User>("/api/auth/users/me", { method: "GET" }),

  promoteUser: (userId: string) =>
    request<User>(`/api/auth/users/${encodeURIComponent(userId)}/promote`, {
      method: "POST",
    }),

  demoteUser: (userId: string) =>
    request<User>(`/api/auth/users/${encodeURIComponent(userId)}/demote`, {
      method: "POST",
    }),

  getGoogleLoginUrl: () => `${API_BASE}/api/auth/login/google`,

  // Products
  listProducts: (params: {
    page?: number;
    size?: number;
    search?: string;
    category_id?: number;
    min_price?: number;
    max_price?: number;
    sort_by?: "price_asc" | "price_desc" | "newest" | "relevance";
  }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.size) qs.set("size", String(params.size));
    if (params.search?.trim()) qs.set("search", params.search.trim());
    if (params.category_id !== undefined) qs.set("category_id", String(params.category_id));
    if (params.min_price !== undefined) qs.set("min_price", String(params.min_price));
    if (params.max_price !== undefined) qs.set("max_price", String(params.max_price));
    if (params.sort_by) qs.set("sort_by", params.sort_by);
    const query = qs.toString();
    return request<Product[]>(
      `/api/products${query ? `?${query}` : ""}`,
      { method: "GET" },
      { auth: false }
    );
  },

  getProduct: (productId: string) =>
    request<Product>(`/api/products/${encodeURIComponent(productId)}`, { method: "GET" }),

  createProducts: (items: ProductCreateInput[]) =>
    request<Product[]>("/api/products/create", {
      method: "POST",
      body: JSON.stringify(items),
    }),

  updateProduct: (productId: string, data: ProductUpdateInput) =>
    request<Product>(`/api/products/${encodeURIComponent(productId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  archiveProduct: (productId: string) =>
    request<Product>(`/api/products/${encodeURIComponent(productId)}/archive`, {
      method: "PATCH",
    }),

  increaseStock: (productId: string, quantity: number) =>
    request<Product>(`/api/products/${encodeURIComponent(productId)}/increase-stock`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    }),

  decreaseStock: (productId: string, quantity: number) =>
    request<Product>(`/api/products/${encodeURIComponent(productId)}/decrease-stock`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    }),

  // Categories
  listCategories: () =>
    request<Category[]>("/api/products/categories/", { method: "GET" }),

  createCategory: (name: string, description?: string) =>
    request<Category>("/api/products/categories/create", {
      method: "POST",
      body: JSON.stringify({ name, description: description || null }),
    }),

  updateCategory: (id: number, name: string, description?: string) =>
    request<Category>(`/api/products/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify({ name, description: description || null }),
    }),

  archiveCategory: (id: number) =>
    request<Category>(`/api/products/categories/${id}/archive`, {
      method: "PUT",
    }),

  // Orders
  createOrder: (
    items: Array<{ product_id: string; quantity: number; price_at_purchase: number }>
  ) =>
    request<unknown>("/api/orders/create-order", {
      method: "POST",
      body: JSON.stringify({ items }),
    }),

  listMyOrders: () => request<Order[]>("/api/orders/my_orders", { method: "GET" }),

  cancelOrder: (orderId: string) =>
    request<unknown>(`/api/orders/${encodeURIComponent(orderId)}/cancel_order`, {
      method: "POST",
    }),
};
