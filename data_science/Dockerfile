# Data Science Dockerfile
FROM python:3.10-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY src/ ./src/
COPY run_pipeline.py .

# Create directories
RUN mkdir -p data models outputs

# Default command - run pipeline
CMD ["python", "run_pipeline.py", "--sample-size", "100000"]
