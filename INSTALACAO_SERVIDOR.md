# Instalação em Servidor Central — Clínica Integrada

Este guia descreve a implantação completa em servidor Linux único usando **Docker Compose**, **HTTPS automático (Caddy)**, **Java 21 + Spring Boot**, **SQLite local em modo WAL**, **migração do PostgreSQL legado** e **backup automático com teste de restauração**.

---

## 1. Pré-requisitos no Servidor

- Ubuntu 22.04+ ou Debian 12+ em disco local **NVMe/SSD**
- Portas `80` e `443` liberadas no firewall (`ufw allow 80,443/tcp`)
- Docker Engine e Docker Compose plugin instalados
- `sqlite3` instalado no host para a rotina diária de backup

> **Regra crítica do SQLite:** o diretório de dados (`CLINIC_DATA_DIR`, padrão `/var/lib/clinica-data`) **deve** estar em disco local do servidor. Nunca monte este diretório em compartilhamentos de rede (NFS, SMB/CIFS ou pastas sincronizadas).

---

## 2. Configuração das Variáveis de Ambiente

Crie o arquivo `.env` na raiz do projeto (ou na pasta `infra/`) a partir do `.env.example`:

```bash
cp .env.example .env
```

Preencha obrigatoriamente os valores abaixo (nunca deixe segredos vazios em produção):

```env
# Domínio público ou interno com TLS automático via Caddy (ex.: agenda.suaclinica.com.br)
CLINIC_DOMAIN=agenda.suaclinica.com.br
CORS_ALLOWED_ORIGINS=https://agenda.suaclinica.com.br

# Gere um segredo aleatório forte com: openssl rand -hex 32
SESSION_SECRET=SUBSTITUA_POR_UM_HASH_ALEATORIO_DE_64_HEX

# Pasta em disco local onde ficará o banco SQLite
CLINIC_DATA_DIR=/var/lib/clinica-data

# Opcional: se definido, cria/atualiza o administrador na subida.
# Se deixado em branco, o sistema exibe a tela segura de primeiro acesso para criar o administrador.
CLINIC_ADMIN_USERNAME=admin
CLINIC_ADMIN_FULLNAME=Administrador da Clínica
CLINIC_ADMIN_PASSCODE=
```

---

## 3. Migração dos Dados do PostgreSQL Legado (Opcional)

Se a clínica já possui dados no banco antigo (`projetoclinica` no PostgreSQL):

1. Crie a pasta local de dados:
   ```bash
   sudo mkdir -p /var/lib/clinica-data
   sudo chown -R 1000:1000 /var/lib/clinica-data
   ```
2. Suba o serviço uma vez ou aplique a migration SQL (`V1__schema_inicial.sql`) no arquivo `/var/lib/clinica-data/clinica.db`:
   ```bash
   sqlite3 /var/lib/clinica-data/clinica.db < backend-spring/src/main/resources/db/migration/V1__schema_inicial.sql
   ```
3. Execute o script de migração informando as credenciais do PostgreSQL por variáveis de ambiente:
   ```bash
   pip install psycopg[binary] bcrypt
   export LEGACY_PG_HOST=127.0.0.1
   export LEGACY_PG_PORT=5432
   export LEGACY_PG_DB=projetoclinica
   export LEGACY_PG_USER=postgres
   export LEGACY_PG_PASSWORD="SENHA_DO_POSTGRES"
   export SQLITE_TARGET_PATH=/var/lib/clinica-data/clinica.db
   python3 infra/scripts/migrate_pg_to_sqlite.py
   ```

O script converte senhas em texto puro para **BCrypt**, transforma datas `DD/MM/AAAA` para o padrão ISO `AAAA-MM-DD`, corrige erros de grafia legados (`Genecologia` → `Ginecologia`, `Gereatria` → `Geriatria`) e vincula agendamentos por ID relacional.

---

## 4. Subir Toda a Aplicação com Um Comando

```bash
docker compose -f infra/docker-compose.yml --env-file .env up -d --build
```

Verifique o estado dos serviços:

```bash
docker compose -f infra/docker-compose.yml ps
```

Acesse `https://SEU_DOMINIO` pelo computador ou celular. Caso não tenha definido `CLINIC_ADMIN_PASSCODE`, cadastre o primeiro administrador diretamente na tela inicial.

---

## 5. Backup Automático Diário + Teste de Restauração

Torne o script executável:

```bash
chmod +x infra/scripts/backup_sqlite.sh
```

Configure o `cron` do servidor (`sudo crontab -e`) para rodar todo dia às **02:00** com envio para outro servidor/storage (`BACKUP_REMOTE_TARGET`):

```cron
0 2 * * * SQLITE_DB_PATH=/var/lib/clinica-data/clinica.db BACKUP_DIR=/var/backups/clinica BACKUP_REMOTE_TARGET=backup@servidor-externo:/backups/clinica/ /opt/clinica/infra/scripts/backup_sqlite.sh >> /var/log/clinica-backup.log 2>&1
```

Em cada execução, o script:
1. Executa `.backup` online sem travar as gravações em modo WAL;
2. Compacta (`.gz`) e gera checksum `SHA-256`;
3. Restaura o arquivo em diretório temporário e valida `PRAGMA integrity_check` e `PRAGMA foreign_key_check`;
4. Envia a cópia para fora do servidor via `rsync` ou `aws s3 cp` e remove backups locais antigos após 30 dias.
