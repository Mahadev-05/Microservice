FROM python:3.11-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app
COPY order-service/pyproject.toml order-service/uv.lock order-service/.python-version ./
RUN uv sync --frozen --no-dev

COPY order-service/app ./app

EXPOSE 8003
CMD ["uv", "run", "--no-sync", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8003"]
