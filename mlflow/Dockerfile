FROM python:3.11-slim

WORKDIR /app

# Install MLflow
RUN pip install "mlflow<3.0.0"

EXPOSE 5001

# Command to run the server
# Store db in a volume for persistence
CMD ["mlflow", "server", \
     "--backend-store-uri", "sqlite:///mlflow.db", \
     "--default-artifact-root", "/mlflow-artifacts", \
     "--host", "0.0.0.0", \
     "--port", "5001"]
