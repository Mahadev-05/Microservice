from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import httpx
from app.routes import auth,orders,products
from app.middleware.auth_middleware import AuthMiddleware
@asynccontextmanager
async def lifespan(app:FastAPI):
    print("intializing System lifespan")
    async_client = httpx.AsyncClient(follow_redirects=False)
    app.state.http_client = async_client
    yield
    print("💤 Shutting down API Gateway: Closing client pool...")
    await async_client.aclose()

app = FastAPI(lifespan=lifespan,redirect_slashes=False)
app.add_middleware(AuthMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(products.router)
app.include_router(orders.router)
@app.get("/")
def get_root():
    return {"message":"Welcome to Gateway"}

@app.get("/api/health")
def get_health():
    return {"status": "ok"}