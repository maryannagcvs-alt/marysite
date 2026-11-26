#!/usr/bin/env bash
# Coloca no ar os dados de um pacote de backup (o mesmo formato do backup.sh e do preparar-dados.ps1).
# Uso no SERVIDOR:  sudo bash /srv/ma-ry/app/deploy/restaurar.sh /caminho/ma-ry-AAAAMMDD-HHMM.tar.gz
# Nada é apagado: os dados atuais vão para /srv/ma-ry/dados/antes-da-restauracao-<data>/.
set -euo pipefail

APP=${APP:-/srv/ma-ry/app}
DADOS=${DADOS:-/srv/ma-ry/dados}
PACOTE=${1:-}
[ -f "$PACOTE" ] || { echo "Informe o arquivo .tar.gz do backup. Ex.: sudo bash $0 /srv/ma-ry/backups/ma-ry-20261125-0315.tar.gz"; exit 1; }

BANCO=$(tar -tzf "$PACOTE" | sed 's#^\./##' | grep -E '^ma-ry-[0-9]{8}-[0-9]{4}\.db$' | head -n1)
[ -n "$BANCO" ] || { echo "Este pacote não tem a cópia do banco (ma-ry-AAAAMMDD-HHMM.db). Nada foi alterado."; exit 1; }

STAMP=$(date +%Y%m%d-%H%M%S)
GUARDA="$DADOS/antes-da-restauracao-$STAMP"
mkdir -p "$DADOS" "$GUARDA"

cd "$APP"
docker compose stop site || true

# guarda o que existe hoje (sem apagar)
for item in ma-ry.db ma-ry.db-wal ma-ry.db-shm uploads .chave-integracoes; do
  [ -e "$DADOS/$item" ] && mv "$DADOS/$item" "$GUARDA/"
done

tar -xzf "$PACOTE" -C "$DADOS"
mv "$DADOS/$BANCO" "$DADOS/ma-ry.db"
mkdir -p "$DADOS/uploads" "$DADOS/backups"
chown -R 1000:1000 "$DADOS"
chmod 700 "$DADOS"

docker compose up -d
echo "Restaurado de $PACOTE. Os dados anteriores estão em $GUARDA (apague só depois de conferir o site)."
