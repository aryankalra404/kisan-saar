# Live KisanSaar (any question, one Param 2 call each) on port 7860. Run the pipeline first.

# 1. Build the Next.js frontend into static files.
FROM node:20-slim AS web
WORKDIR /w
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2. Python API + search engine, serving the frontend from web/out.
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONPATH=/app/src
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src src
COPY --from=web /w/out web/out
COPY data/index.parquet data/index.parquet
COPY vectors/corpus.npy vectors/corpus.npy
COPY cache cache
EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
