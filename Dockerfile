# Stage 1: Build stage with uv
FROM ghcr.io/astral-sh/uv:latest AS uv_bin
FROM python:3.13-slim AS builder

WORKDIR /app

# Copy uv binary
COPY --from=uv_bin /uv /uvx /bin/

# Copy dependency files
COPY pyproject.toml uv.lock* ./

# Sync dependencies into virtualenv without dev tools
RUN uv sync --frozen --no-dev --no-editable

# Stage 2: Runtime container vessel
FROM python:3.13-slim AS runtime

# Create non-root app user
RUN groupadd -g 10001 appgroup && \
    useradd -u 10001 -g appgroup -s /bin/bash -m appuser

WORKDIR /app

# Copy app source and environment
COPY . /app
COPY --from=builder /app/.venv /app/.venv

# Set permissions for non-root runtime
RUN chown -R appuser:appgroup /app && \
    chmod +x /app/docker-entrypoint.sh

ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

USER appuser

EXPOSE 8000

ENTRYPOINT ["/app/docker-entrypoint.sh"]