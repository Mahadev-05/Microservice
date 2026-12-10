import os
import unittest

os.environ.setdefault("AUTH_SERVICE_URL", "http://localhost:8001")
os.environ.setdefault("PRODUCT_SERVICE_URL", "http://localhost:8002")
os.environ.setdefault("ORDER_SERVICE_URL", "http://localhost:8003")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key")
os.environ.setdefault("JWT_ALGORITHM", "HS256")

import httpx
from jose import jwt
from app.main import app


class GatewayTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://test",
        )

    async def asyncTearDown(self):
        await self.client.aclose()

    async def test_root_and_health(self):
        r_root = await self.client.get("/")
        self.assertEqual(r_root.status_code, 200)
        self.assertEqual(r_root.json(), {"message": "Welcome to Gateway"})

        r_health = await self.client.get("/api/health")
        self.assertEqual(r_health.status_code, 200)
        self.assertEqual(r_health.json(), {"status": "ok"})

    async def test_protected_route_requires_valid_jwt(self):
        r_missing = await self.client.get("/api/orders/my_orders")
        self.assertEqual(r_missing.status_code, 401)
        self.assertEqual(r_missing.json(), {"detail": "Missing token"})

        r_bad = await self.client.get(
            "/api/orders/my_orders",
            headers={"Authorization": "Bearer invalid-token"},
        )
        self.assertEqual(r_bad.status_code, 401)
        self.assertEqual(r_bad.json(), {"detail": "Invalid token"})

    async def test_cors_preflight(self):
        r = await self.client.options(
            "/api/products/",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers.get("access-control-allow-origin"), "http://localhost:5173")

    async def test_valid_jwt_decodes_user_context(self):
        token = jwt.encode(
            {"sub": "user-123", "role": "user", "email": "u@example.com"},
            "test-secret-key",
            algorithm="HS256",
        )
        from app.core.security import verify_token

        payload = verify_token(token)
        self.assertIsNotNone(payload)
        self.assertEqual(payload["sub"], "user-123")
        self.assertEqual(payload["role"], "user")


if __name__ == "__main__":
    unittest.main()
