#!/usr/bin/env bash
# Backup diário do site MA RY (banco + uploads + chave das integrações), com rotação.
# Roda no SERVIDOR (agendado pelo instalar-servidor.sh às 03:15). Manual: sudo bash /srv/ma-ry/app/deploy/backup.sh
#
# Gera /srv/ma-ry/backups/ma-ry-AAAAMMDD-HHMM.tar.gz contendo:
#   ma-ry-AAAAMMDD-HHMM.db  (cópia consistente do banco, feita com o site no ar)
#   uploads/                (fotos, músicas, winks, arquivos de clientes)
#   .chave-integracoes      (abre os tokens do Google salvos no banco)
# Se /srv/ma-ry/backup.conf tiver REMOTO=..., envia também para fora da VM (rclone; ex.: REMOTO="cripto-oracle: cripto-r2:", veja o tutorial, 11.2).
set -euo pipefail

APP=${APP:-/srv/ma-ry/app}
DADOS=${DADOS:-/srv/ma-ry/dados}
DESTINO=${DESTINO:-/srv/ma-ry/backups}
MANTER_DIAS=14          # quantos dias de backup ficam na VM
MANTER_DIAS_REMOTO=30   # quantos dias ficam no Object Storage
REMOTO=""               # ex.: "cripto-oracle: cripto-r2:"  (configurado em /srv/ma-ry/backup.conf)
[ -f /srv/ma-ry/backup.conf ] && . /srv/ma-ry/backup.conf

STAMP=$(date +%Y%m%d-%H%M)
NOME="ma-ry-$STAMP"
mkdir -p "$DESTINO"
chmod 700 "$DESTINO"
echo "[$(date '+%F %T')] backup $NOME"

# 1) cópia consistente do banco (dentro do contêiner, sem parar o site)
cd "$APP"
docker compose exec -T site node --disable-warning=ExperimentalWarning scripts/backup-db.js "/data/backups/auto/$NOME.db"

# 2) pacote: tudo da pasta de dados, menos o banco "vivo" e as cópias antigas; mais a cópia nova
TAR="$DESTINO/$NOME.tar.parcial"
tar -C "$DADOS" -cf "$TAR" \
  --exclude='./ma-ry.db' --exclude='./ma-ry.db-wal' --exclude='./ma-ry.db-shm' \
  --exclude='./backups' --exclude='./antes-da-restauracao-*' .
tar -C "$DADOS/backups/auto" -rf "$TAR" "$NOME.db"
gzip -c "$TAR" > "$DESTINO/$NOME.tar.gz.parcial"
rm -f "$TAR"
mv "$DESTINO/$NOME.tar.gz.parcial" "$DESTINO/$NOME.tar.gz"
chmod 600 "$DESTINO/$NOME.tar.gz"
rm -f "$DADOS/backups/auto/$NOME.db"      # a cópia já está dentro do pacote
tar -tzf "$DESTINO/$NOME.tar.gz" >/dev/null   # confere se o pacote abre
echo "  pacote: $DESTINO/$NOME.tar.gz ($(du -h "$DESTINO/$NOME.tar.gz" | cut -f1))"

# 3) rotação na VM
find "$DESTINO" -maxdepth 1 -name 'ma-ry-*.tar.gz' -mtime +"$MANTER_DIAS" -print -delete

# 4) cópia para fora da VM (opcional)
if [ -n "$REMOTO" ]; then
  if command -v rclone >/dev/null; then
    # REMOTO aceita mais de um destino separado por espaço (ex.: "cripto-oracle: cripto-r2:");
    # se um falhar, os outros continuam
    for R in $REMOTO; do
      if rclone copy "$DESTINO/$NOME.tar.gz" "$R" --config /srv/ma-ry/rclone.conf; then
        rclone delete "$R" --config /srv/ma-ry/rclone.conf --min-age "${MANTER_DIAS_REMOTO}d" --include 'ma-ry-*.tar.gz' || true
        echo "  enviado para $R"
      else
        echo "  AVISO: falhou o envio para $R" >&2
      fi
    done
  else
    echo "  AVISO: REMOTO configurado mas o rclone não está instalado" >&2
  fi
fi

# 5) aviso de disco
LIVRE_MB=$(df -Pm "$DESTINO" | awk 'NR==2{print $4}')
[ "$LIVRE_MB" -lt 2048 ] && echo "  AVISO: só ${LIVRE_MB} MB livres no disco" >&2
echo "[$(date '+%F %T')] fim"
