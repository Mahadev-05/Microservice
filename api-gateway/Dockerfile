FROM python:3.11-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app
COPY api-gateway/pyproject.toml api-gateway/uv.lock api-gateway/.python-version ./
RUN uv sync --frozen --no-dev

COPY api-gateway/app ./app

EXPOSE 8000
CMD ["uv", "run", "--no-sync", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
