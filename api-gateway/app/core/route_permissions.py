PUBLIC_ROUTES = [
    ("GET","/"),
    ("GET","/api/health"),
    ("GET","/favicon.ico"),
    ("GET","/docs"),
    ("GET","/openapi.json"),
    ("GET","/redoc"),
    ("POST","/api/auth/login"),
    ("GET","/api/auth/login/google"),
    ("GET","/api/auth/google/callback"),

    ("POST","/api/auth/register"),

    ("GET","/api/auth/verify-email"),

    ("POST","/api/auth/forgot-password"),
    ("POST","/api/auth/reset-password"),

    ("GET","/api/auth/refresh-tokens"),
    ("GET","/api/auth/refresh-token"),

    ("GET","/api/products"),
    ("GET","/api/products/"),
]