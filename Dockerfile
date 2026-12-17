# Hugging Face Spaces (Docker SDK) or any container host. Serves on port 7860.
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONPATH=/app/src
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src src
COPY data/corpus.parquet data/corpus.parquet
COPY vectors/corpus.npy vectors/corpus.npy
COPY cache cache
EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
