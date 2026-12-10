FROM python:3.11-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app
COPY product-service/pyproject.toml product-service/uv.lock product-service/.python-version ./
RUN uv sync --frozen --no-dev

COPY product-service/app ./app

EXPOSE 8002
CMD ["uv", "run", "--no-sync", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8002"]
