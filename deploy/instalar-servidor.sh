#!/usr/bin/env bash
# Prepara uma VM Ubuntu (22.04 ou 24.04) da Oracle Cloud para o site MA RY. Pode rodar mais de uma vez.
# Uso (no servidor, depois de clonar o repositório em /srv/ma-ry/app):
#   sudo bash /srv/ma-ry/app/deploy/instalar-servidor.sh
# O que faz: atualizações automáticas de segurança, libera as portas 80/443 no firewall interno da VM,
# instala o Docker oficial, cria as pastas de dados e agenda o backup diário.
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Rode com sudo: sudo bash $0"; exit 1; }
USUARIO=${SUDO_USER:-ubuntu}
export DEBIAN_FRONTEND=noninteractive

echo "== 1/6 Atualizando o sistema"
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl git gnupg unattended-upgrades iptables-persistent rclone
dpkg-reconfigure -f noninteractive unattended-upgrades || true

echo "== 2/6 Firewall interno da VM: liberando 80 e 443"
# As imagens Ubuntu da Oracle bloqueiam tudo menos SSH (22) no iptables. Insere antes da regra REJECT.
liberar() { # proto porta
  if ! iptables -C INPUT -p "$1" --dport "$2" -m state --state NEW -j ACCEPT 2>/dev/null; then
    local linha; linha=$(iptables -L INPUT --line-numbers -n | awk '/REJECT/{print $1; exit}')
    if [ -n "$linha" ]; then iptables -I INPUT "$linha" -p "$1" --dport "$2" -m state --state NEW -j ACCEPT
    else iptables -A INPUT -p "$1" --dport "$2" -m state --state NEW -j ACCEPT; fi
  fi
}
liberar tcp 80; liberar tcp 443; liberar udp 443
netfilter-persistent save

echo "== 3/6 Instalando o Docker (repositório oficial)"
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker            # Docker liga sozinho quando a VM reinicia
usermod -aG docker "$USUARIO"

echo "== 4/6 Memória extra (só em VM pequena)"
MEM_MB=$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo)
if [ "$MEM_MB" -lt 3000 ] && [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== 5/6 Pastas do site"
mkdir -p /srv/ma-ry/dados /srv/ma-ry/backups
chown -R 1000:1000 /srv/ma-ry/dados      # 1000 = usuário "node" dentro do contêiner
chmod 700 /srv/ma-ry/dados /srv/ma-ry/backups
[ -d /srv/ma-ry/app ] && chown -R "$USUARIO":"$USUARIO" /srv/ma-ry/app
if [ ! -f /srv/ma-ry/producao.env ] && [ -f /srv/ma-ry/app/deploy/producao.env.exemplo ]; then
  cp /srv/ma-ry/app/deploy/producao.env.exemplo /srv/ma-ry/producao.env
  sed -i "s/^SESSION_SALT=$/SESSION_SALT=$(openssl rand -hex 32)/" /srv/ma-ry/producao.env
  echo "   criado /srv/ma-ry/producao.env (preencha DOMINIO, BASE_URL e EMAIL_CERTIFICADO)"
fi
[ -f /srv/ma-ry/producao.env ] && chmod 600 /srv/ma-ry/producao.env

echo "== 6/6 Backup diário às 03:15"
cat > /etc/cron.d/ma-ry-backup <<'CRON'
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
15 3 * * * root bash /srv/ma-ry/app/deploy/backup.sh >> /var/log/ma-ry-backup.log 2>&1
# Atualização automática sem GitHub Actions (opcional): tire o "#" da linha abaixo
# 30 4 * * * ubuntu bash /srv/ma-ry/app/deploy/atualizar.sh >> /var/log/ma-ry-atualizar.log 2>&1
CRON
chmod 644 /etc/cron.d/ma-ry-backup
touch /var/log/ma-ry-backup.log /var/log/ma-ry-atualizar.log
chown "$USUARIO" /var/log/ma-ry-atualizar.log

echo
echo "Pronto. Saia (exit) e entre de novo no SSH para o usuário $USUARIO poder usar o Docker sem sudo."
