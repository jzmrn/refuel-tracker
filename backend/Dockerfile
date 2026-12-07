# Build stage
FROM python:3.11-slim AS builder

WORKDIR /build

# Copy dependency files
COPY backend/pyproject.toml ./
COPY lib/ /lib/

# Create virtual environment and install dependencies
RUN python -m venv /opt/venv && \
    /opt/venv/bin/python -m pip install --no-cache-dir -e .

# Production stage
FROM python:3.11-slim AS production

WORKDIR /app

# Install only runtime dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -r -s /bin/false app

# Copy virtual environment from builder
COPY --from=builder /opt/venv /opt/venv

# Set PATH to use venv
ENV PATH="/opt/venv/bin:$PATH"

# Copy application code
COPY --chown=app:app backend/app/ ./app/

# Create data and backup directories
RUN mkdir -p /app/data && chown -R app:app /app

USER app

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Run the application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
