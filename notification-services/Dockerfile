FROM python:3.11-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /workspace
COPY contracts ./contracts
COPY notification-services/pyproject.toml notification-services/uv.lock notification-services/.python-version ./notification-services/

WORKDIR /workspace/notification-services
RUN uv sync --frozen --no-dev --no-editable

COPY notification-services/app ./app

EXPOSE 8004
CMD ["uv", "run", "--no-sync", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8004"]
