#!/usr/bin/env bash
set -euo pipefail

IMAGE=${1:?imagem}
NAME=api-measure
PORT=${PORT:-18080}
SUMMARY=${GITHUB_STEP_SUMMARY:-/dev/stdout}
WAIT_SECONDS=${WAIT_SECONDS:-300}

docker rm -f "$NAME" >/dev/null 2>&1 || true

now() {
  python3 -c 'import time; print(time.time())'
}

memory() {
  docker stats --no-stream --format '{{.MemUsage}}' "$NAME"
}

preview_body() {
  python3 - "$1" <<'PY'
import json, sys
modules = int(sys.argv[1])
print(json.dumps({
    "artifactId": "pedido-api",
    "groupId": "com.acme",
    "architectureStyle": "HEXAGONAL_MODULAR" if modules > 1 else "HEXAGONAL_LAYERED",
    "modules": ["modulo%d" % index for index in range(modules)],
    "bootVersion": "4.2.1",
    "javaVersion": "25",
    "kit": "BASIC",
    "dependencies": ["web", "validation", "actuator", "jpa", "flyway", "lombok", "logs-json"],
    "extras": ["docker-compose", "github-actions"],
    "bannerText": "pedido-api",
}))
PY
}

average_ms() {
  local body=$1 runs=$2 endpoint=${3:-preview} total=0 elapsed
  for _ in $(seq 1 "$runs"); do
    elapsed=$(curl -s -o /dev/null -w '%{time_total}' -m 120 -H 'Content-Type: application/json' -d "$body" "http://localhost:$PORT/api/projects/$endpoint")
    total=$(python3 -c "print($total + $elapsed)")
  done
  python3 -c "print(round($total / $runs * 1000))"
}

started=$(now)
docker run -d --name "$NAME" --memory=512m --cpus=0.1 -e SPRING_PROFILES_ACTIVE=prod -p "$PORT:8080" "$IMAGE" >/dev/null

responded=no
deadline=$((SECONDS + WAIT_SECONDS))
while [ $SECONDS -lt $deadline ]; do
  if [ "$(docker inspect -f '{{.State.Running}}' "$NAME")" != "true" ]; then
    break
  fi
  if curl -fs -o /dev/null -m 2 "http://localhost:$PORT/health"; then
    responded=yes
    break
  fi
  sleep 1
done
start_seconds=$(python3 -c "print(round($(now) - $started, 1))")

if [ "$responded" = yes ]; then
  sleep 15
  idle=$(memory)
  one=$(preview_body 1)
  twenty=$(preview_body 20)
  avg_one=$(average_ms "$one" 10)
  avg_twenty=$(average_ms "$twenty" 10)
  for _ in $(seq 1 50); do
    curl -s -o /dev/null -m 120 -H 'Content-Type: application/json' -d "$one" "http://localhost:$PORT/api/projects/preview"
  done
  sleep 5
  after=$(memory)
  gen_one=$(average_ms "$one" 10 generate)
  gen_twenty=$(average_ms "$twenty" 10 generate)
  for _ in $(seq 1 50); do
    curl -s -o /dev/null -m 120 -H 'Content-Type: application/json' -d "$one" "http://localhost:$PORT/api/projects/generate"
  done
  sleep 5
  after_generate=$(memory)
fi

running=$(docker inspect -f '{{.State.Running}}' "$NAME")
oom=$(docker inspect -f '{{.State.OOMKilled}}' "$NAME")

{
  echo "### Medições da imagem da API (--memory=512m --cpus=0.1)"
  echo ""
  echo "| Medida | Valor |"
  echo "|---|---|"
  echo "| Arquitetura | $(uname -m) |"
  echo "| Tempo até o /health responder | ${start_seconds} s ($responded) |"
  if [ "$responded" = yes ]; then
    echo "| Memória parado | $idle |"
    echo "| Memória após 50 previews | $after |"
    echo "| Preview com 1 módulo (média de 10) | ${avg_one} ms |"
    echo "| Preview com 20 módulos (média de 10) | ${avg_twenty} ms |"
    echo "| Geração do ZIP com 1 módulo (média de 10) | ${gen_one} ms |"
    echo "| Geração do ZIP com 20 módulos (média de 10) | ${gen_twenty} ms |"
    echo "| Memória após 50 gerações | $after_generate |"
  fi
  echo "| Container rodando ao final | $running |"
  echo "| Morto por falta de memória | $oom |"
} >> "$SUMMARY"

if [ "$oom" = "true" ] || [ "$running" != "true" ]; then
  echo "FALHA: o container morreu (OOMKilled=$oom, rodando=$running)"
  docker logs "$NAME" | tail -50
  docker rm -f "$NAME" >/dev/null
  exit 1
fi

docker rm -f "$NAME" >/dev/null
