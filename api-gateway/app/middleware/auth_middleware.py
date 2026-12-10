from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.responses import JSONResponse
from app.core.route_permissions import PUBLIC_ROUTES
from app.core.security import verify_token


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        path = request.url.path
        method = request.method
        print(path,"middleware")
        if (method,path) in PUBLIC_ROUTES or (
            method == "POST"
            and path.startswith("/api/auth/")
            and path.endswith("/reset-password")
        ):
            print("hello")
            return await call_next(request)
        
        token = request.headers.get(
            "Authorization"
        )
        
        if not token:
            return JSONResponse(
                status_code=401,
                content={"detail": "Missing token"},
            )

        token = token.replace(
            "Bearer ",""
        )
        # print(token)
        payload = verify_token(token)

        # print(payload)
        
        if payload is None:
            return JSONResponse(
                status_code=401,
                content={"detail": "Invalid token"},
            )

        request.state.user = {
            "id":payload["sub"],
            "role":payload["role"],
            "email":payload["email"]
        }

        response = await call_next(request)

        return response