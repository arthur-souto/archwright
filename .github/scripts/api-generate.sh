#!/usr/bin/env bash
set -euo pipefail

BASE_URL=${1:-http://localhost:8080}
WORK_DIR=${2:?pasta de trabalho}

REQUEST='{"artifactId":"pedido-api","groupId":"com.acme","architectureStyle":"HEXAGONAL_MODULAR","modules":["pedidos","pagamentos"],"bootVersion":"4.2.1","javaVersion":"25","kit":"BASIC","dependencies":["web","validation","actuator","logs-json"],"extras":["github-actions"],"bannerText":"pedido-api"}'

rm -rf "$WORK_DIR"
mkdir -p "$WORK_DIR"

status=$(curl -s -o "$WORK_DIR/pedido-api.zip" -D "$WORK_DIR/headers.txt" -w '%{http_code}' -H 'Content-Type: application/json' -d "$REQUEST" "$BASE_URL/api/projects/generate")

if [ "$status" != "200" ]; then
  echo "FALHA: generate respondeu $status"
  exit 1
fi

for header in 'content-type: application/zip' 'content-disposition: attachment; filename="pedido-api.zip"' 'cache-control: no-store' 'content-length:'; do
  if ! tr -d '\r' < "$WORK_DIR/headers.txt" | tr 'A-Z' 'a-z' | grep -qF "$header"; then
    echo "FALHA: cabeçalho ausente: $header"
    cat "$WORK_DIR/headers.txt"
    exit 1
  fi
done
echo "ok: generate = 200 com os cabeçalhos do contrato"

unzip -q "$WORK_DIR/pedido-api.zip" -d "$WORK_DIR"

if [ ! -x "$WORK_DIR/pedido-api/mvnw" ]; then
  echo "FALHA: o mvnw do ZIP não é executável"
  exit 1
fi
echo "ok: mvnw executável"

cd "$WORK_DIR/pedido-api"
./mvnw -B verify
echo "ok: o projeto gerado passou no ./mvnw -B verify"
