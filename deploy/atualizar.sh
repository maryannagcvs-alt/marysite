#!/usr/bin/env bash
# Atualiza o site com a versão mais nova do GitHub (branch main) e reconstrói o contêiner.
# Usado pelo GitHub Actions (deploy.yml) e também à mão:  bash /srv/ma-ry/app/deploy/atualizar.sh
# Antes de atualizar faz um backup. Os dados (/srv/ma-ry/dados) não são tocados.
set -euo pipefail

APP=${APP:-/srv/ma-ry/app}
BRANCH=${BRANCH:-main}
cd "$APP"

git fetch --quiet origin "$BRANCH"
if [ "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$BRANCH")" ] && [ "${FORCAR:-0}" != "1" ]; then
  echo "Já está na versão mais nova ($(git rev-parse --short HEAD))."
  exit 0
fi

# backup antes (se o site estiver rodando)
if docker compose ps --status running --services 2>/dev/null | grep -qx site; then
  sudo bash "$APP/deploy/backup.sh"
fi

git merge --ff-only "origin/$BRANCH"
docker compose up -d --build --remove-orphans
docker image prune -f >/dev/null
echo "Atualizado para $(git rev-parse --short HEAD): $(git log -1 --pretty=%s)"
