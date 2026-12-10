FROM python:3.11-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /workspace
COPY contracts ./contracts
COPY auth-service/pyproject.toml auth-service/uv.lock auth-service/.python-version ./auth-service/

WORKDIR /workspace/auth-service
RUN uv sync --frozen --no-dev --no-editable

COPY auth-service/app ./app

EXPOSE 8001
CMD ["uv", "run", "--no-sync", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
