# Entorno del pipeline. Desde la raíz del repositorio:
#   docker build -t lahiguera-pipeline pipeline
#   docker run --rm -v "$PWD":/p -w /p/pipeline lahiguera-pipeline sh -c "python fetch.py && python bake.py"
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libexpat1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir --disable-pip-version-check -r /tmp/requirements.txt
