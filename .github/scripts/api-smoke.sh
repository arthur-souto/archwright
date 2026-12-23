#!/usr/bin/env bash
set -euo pipefail

BASE_URL=${1:-http://localhost:8080}
WAIT_SECONDS=${2:-120}

VALID='{"artifactId":"pedido-api","groupId":"com.acme","architectureStyle":"HEXAGONAL_LAYERED","modules":["pedido"],"bootVersion":"4.2.1","javaVersion":"25","kit":"NONE","dependencies":["web"]}'
INVALID='{"artifactId":"Pedido API","groupId":"","architectureStyle":"HEXAGONAL_LAYERED"}'

status() {
  curl -s -o /dev/null -w '%{http_code}' "$@"
}

expect() {
  local label=$1 expected=$2 actual=$3
  if [ "$expected" != "$actual" ]; then
    echo "FALHA: $label esperava $expected e recebeu $actual"
    exit 1
  fi
  echo "ok: $label = $actual"
}

deadline=$((SECONDS + WAIT_SECONDS))
until curl -fs -o /dev/null -m 2 "$BASE_URL/health"; do
  if [ $SECONDS -ge $deadline ]; then
    echo "FALHA: /health não respondeu em ${WAIT_SECONDS}s"
    exit 1
  fi
  sleep 2
done
echo "ok: /health respondeu em ${SECONDS}s"

expect "preview válido" 200 "$(status -H 'Content-Type: application/json' -d "$VALID" "$BASE_URL/api/projects/preview")"
expect "preview inválido" 400 "$(status -H 'Content-Type: application/json' -d "$INVALID" "$BASE_URL/api/projects/preview")"

expect "generate inválido" 400 "$(status -H 'Content-Type: application/json' -d "$INVALID" "$BASE_URL/api/projects/generate")"
expect "generate válido" 200 "$(status -H 'Content-Type: application/json' -d "$VALID" "$BASE_URL/api/projects/generate")"

body=$(curl -s -H 'Content-Type: application/json' -d "$INVALID" "$BASE_URL/api/projects/preview")
case "$body" in
  *VALIDATION_FAILED*) echo "ok: o 400 traz VALIDATION_FAILED" ;;
  *) echo "FALHA: o 400 não traz VALIDATION_FAILED: $body"; exit 1 ;;
esac

expect "/v3/api-docs fechado" 404 "$(status "$BASE_URL/v3/api-docs")"
expect "/swagger-ui/index.html fechado" 404 "$(status "$BASE_URL/swagger-ui/index.html")"
expect "/swagger-ui.html fechado" 404 "$(status "$BASE_URL/swagger-ui.html")"
