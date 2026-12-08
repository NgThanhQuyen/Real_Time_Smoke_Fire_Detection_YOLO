# ==============================================================================
# FLARE Backend - FastAPI & YOLO11 Vision Engine
# ==============================================================================
FROM python:3.11-slim

# Prevent Python from writing .pyc files and enable unbuffered logging
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    YOLO_CONFIG_DIR=/app/runtime/ultralytics

WORKDIR /app

# Install system dependencies required for OpenCV, FFmpeg, Vietnamese Unicode fonts, and health checks
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libgl1 \
    libglib2.0-0 \
    fonts-dejavu-core \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install PyTorch CPU first to minimize Docker image size and build time
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu

# Install backend dependencies
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

# Copy backend application code and initial model directory
COPY backend/ /app/backend/
COPY models/ /app/models/

# Create runtime directory structure
RUN mkdir -p /app/runtime/db \
             /app/runtime/uploads \
             /app/runtime/rendered \
             /app/runtime/evidence \
             /app/runtime/feedback \
             /app/runtime/exports \
             /app/runtime/models \
             /app/runtime/ultralytics \
             /app/runtime/tmp

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:8000/api/health || exit 1

CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]

