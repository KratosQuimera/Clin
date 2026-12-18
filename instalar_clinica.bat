@echo off
chcp 65001 >nul
title Instalador e Gerador EXE/MSI - Clinica Integrada
setlocal

cd /d "%~dp0"

echo ============================================================================
echo   INSTALADOR E GERADOR DE EXECUTAVEL ^(.EXE^) E INSTALADOR ^(.MSI^)
echo   CLINICA INTEGRADA
echo ============================================================================
echo   Diretorio do projeto: %CD%
echo ============================================================================
echo.

set "MISSING_FILES=0"

:: ----------------------------------------------------------------------------
:: 1. Verificar / Instalar Node.js e npm
:: ----------------------------------------------------------------------------
echo [1/8] Verificando Node.js e npm...
where node >nul 2>&1
if errorlevel 1 (
  echo [AVISO] Node.js nao foi encontrado neste computador.
  where winget >nul 2>&1
  if errorlevel 1 (
    echo [ERRO] Instale o Node.js LTS manualmente em: https://nodejs.org/
    echo        Apos instalar, execute este arquivo novamente.
    pause
    exit /b 1
  )
  echo Instalando Node.js LTS via winget...
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo [ERRO] Falha ao instalar o Node.js automaticamente.
    echo        Instale manualmente em: https://nodejs.org/
    pause
    exit /b 1
  )
  echo.
  echo [ACAO NECESSARIA] Node.js foi instalado.
  echo Feche esta janela e execute instalar_clinica.bat novamente para
  echo atualizar as variaveis de ambiente ^(PATH^).
  pause
  exit /b 0
)

for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"
for /f "delims=" %%v in ('call npm -v') do set "NPM_VER=%%v"
echo [OK] Node.js %NODE_VER% / npm %NPM_VER% encontrado.
echo.

:: ----------------------------------------------------------------------------
:: 2. Verificar arquivos essenciais do projeto e do empacotamento Windows
:: ----------------------------------------------------------------------------
echo [2/8] Verificando arquivos essenciais da aplicacao e do instalador...
for %%F in (
  "package.json"
  "index.html"
  "tsconfig.json"
  "vite.config.ts"
  "server.ts"
  "server\app.ts"
  "server\db.ts"
  "server\auth.ts"
  "src\main.tsx"
  "src\App.tsx"
  "src\index.css"
  "src\shared\clinic.ts"
  "electron\main.cjs"
  "electron\preload.cjs"
  "electron\server-entry.ts"
  "scripts\build-server.mjs"
  "electron-builder.json"
  "backend-spring\pom.xml"
  "infra\docker-compose.yml"
) do (
  if not exist "%%~F" (
    echo [FALTANDO] %%~F
    set "MISSING_FILES=1"
  )
)

if "%MISSING_FILES%"=="1" (
  echo.
  echo [ERRO] Um ou mais arquivos do codigo-fonte estao ausentes.
  echo        Verifique se voce extraiu/baixou o projeto completo antes de executar.
  pause
  exit /b 1
)
echo [OK] Todos os arquivos essenciais foram encontrados.
echo.

:: ----------------------------------------------------------------------------
:: 3. Criar pastas e arquivos de ambiente faltantes (.env, data, backups, build)
:: ----------------------------------------------------------------------------
echo [3/8] Preparando pastas locais, icone e arquivo de ambiente ^(.env^)...

if not exist "data" (
  mkdir "data"
  echo [CRIADO] Pasta data\ ^(banco SQLite local^).
) else (
  echo [OK] Pasta data\ ja existe.
)

if not exist "backups" (
  mkdir "backups"
  echo [CRIADO] Pasta backups\ ^(copias de seguranca locais^).
) else (
  echo [OK] Pasta backups\ ja existe.
)

if not exist "release" (
  mkdir "release"
  echo [CRIADO] Pasta release\ ^(saida dos arquivos .exe e .msi^).
)

if not exist "build" (
  mkdir "build"
)

if not exist "build\icon.png" (
  echo [CRIADO] Gerando icone padrao em build\icon.png...
  node --input-type=module -e "import fs from 'node:fs'; import zlib from 'node:zlib'; const s=256, raw=Buffer.alloc((s*4+1)*s), r=52; const inR=(x,y)=>{const cx=Math.max(r,Math.min(s-1-r,x)),cy=Math.max(r,Math.min(s-1-r,y));return (x-cx)*(x-cx)+(y-cy)*(y-cy)<=r*r;}; for(let y=0;y<s;y++){const rs=y*(s*4+1); raw[rs]=0; for(let x=0;x<s;x++){const i=rs+1+x*4; if(!inR(x,y)){continue;} const inC=(x>=104&&x<=151&&y>=56&&y<=199)||(x>=56&&x<=199&&y>=104&&y<=151); raw[i]=inC?255:15; raw[i+1]=inC?255:118; raw[i+2]=inC?255:110; raw[i+3]=255;}} const crc=(b)=>{let c=0xffffffff; for(let i=0;i<b.length;i++){c^=b[i]; for(let k=0;k<8;k++) c=(c>>>1)^(0xedb88320&-(c&1));} return (c^0xffffffff)>>>0;}; const ch=(t,d)=>{const tb=Buffer.from(t,'ascii'),l=Buffer.alloc(4),cb=Buffer.alloc(4); l.writeUInt32BE(d.length,0); cb.writeUInt32BE(crc(Buffer.concat([tb,d])),0); return Buffer.concat([l,tb,d,cb]);}; const ih=Buffer.alloc(13); ih.writeUInt32BE(s,0); ih.writeUInt32BE(s,4); ih[8]=8; ih[9]=6; fs.writeFileSync('build/icon.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]));"
) else (
  echo [OK] Icone build\icon.png encontrado.
)

if not exist ".env" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env" >nul
    echo [CRIADO] Arquivo .env copiado de .env.example.
  ) else (
    (
      echo # Configuracao gerada automaticamente pelo instalador
      echo SQLITE_DB_PATH="./data/clinica.db"
      echo CLINIC_DATA_DIR="./data"
      echo CLINIC_DOMAIN="localhost"
      echo CORS_ALLOWED_ORIGINS="http://localhost:3000"
      echo SESSION_SECRET=
      echo CLINIC_ADMIN_USERNAME="admin"
      echo CLINIC_ADMIN_FULLNAME="Administrador da Clinica"
      echo CLINIC_ADMIN_PASSCODE=
      echo BACKUP_DIR="./backups"
      echo BACKUP_RETENTION_DAYS=30
    ) > ".env"
    echo [CRIADO] Arquivo .env padrao gerado automaticamente.
  )
) else (
  echo [OK] Arquivo .env ja existe.
)

:: Gera SESSION_SECRET forte se estiver vazio ou ausente no .env
node --input-type=module -e "import fs from 'node:fs'; import crypto from 'node:crypto'; const p='.env'; let t=fs.readFileSync(p,'utf8'); if(/^SESSION_SECRET=\s*$/m.test(t)){t=t.replace(/^SESSION_SECRET=\s*$/m,'SESSION_SECRET='+crypto.randomBytes(32).toString('hex')); fs.writeFileSync(p,t,'utf8'); console.log('[CRIADO] SESSION_SECRET seguro gerado em .env.');} else if(!/^SESSION_SECRET=/m.test(t)){t+='\nSESSION_SECRET='+crypto.randomBytes(32).toString('hex')+'\n'; fs.writeFileSync(p,t,'utf8'); console.log('[CRIADO] SESSION_SECRET seguro adicionado em .env.');} else {console.log('[OK] SESSION_SECRET ja configurado em .env.');}"
echo.

:: ----------------------------------------------------------------------------
:: 4. Instalar dependencias Node.js (Frontend + Servidor Express/SQLite)
:: ----------------------------------------------------------------------------
echo [4/8] Instalando dependencias Node.js ^(npm^)...
if exist "package-lock.json" (
  call npm ci
  if errorlevel 1 (
    echo [AVISO] npm ci falhou; tentando npm install...
    call npm install
    if errorlevel 1 goto :fail_npm
  )
) else (
  call npm install
  if errorlevel 1 goto :fail_npm
)

:: Confirma que o modulo nativo SQLite carrega corretamente neste Windows
node --input-type=module -e "import Database from 'better-sqlite3'; const d=new Database(':memory:'); d.close(); console.log('[OK] Driver SQLite (better-sqlite3) validado.');"
if errorlevel 1 (
  echo [AVISO] Recompilando better-sqlite3 para esta versao do Node.js...
  call npm rebuild better-sqlite3
  if errorlevel 1 (
    echo [ERRO] Nao foi possivel compilar o modulo better-sqlite3.
    echo        Verifique se o Node.js LTS esta atualizado ou se as Build Tools estao instaladas.
    pause
    exit /b 1
  )
)
echo.

:: ----------------------------------------------------------------------------
:: 5. Verificar ferramentas opcionais (Java 21/Maven, Python, Docker)
:: ----------------------------------------------------------------------------
echo [5/8] Verificando componentes opcionais ^(Spring Boot, Migracao, Docker^)...

where java >nul 2>&1
if not errorlevel 1 (
  echo [OK] Java detectado no sistema.
) else (
  echo [OPCIONAL] Java 21 nao instalado ^(necessario apenas para backend-spring^).
)

where mvn >nul 2>&1
if not errorlevel 1 (
  echo [OK] Maven detectado. Baixando dependencias do backend Spring Boot...
  call mvn -f "backend-spring\pom.xml" -q -B dependency:go-offline
  if errorlevel 1 (
    echo [AVISO] Algumas dependencias Maven nao puderam ser baixadas agora.
  ) else (
    echo [OK] Dependencias Java/Spring Boot baixadas com sucesso.
  )
) else (
  echo [OPCIONAL] Maven nao instalado ^(aplicacao desktop/Node ja funciona sem Maven^).
)

where python >nul 2>&1
if not errorlevel 1 (
  echo [OK] Python detectado ^(script infra\scripts\migrate_pg_to_sqlite.py disponivel^).
) else (
  echo [OPCIONAL] Python nao instalado ^(necessario apenas para migrar PostgreSQL legado^).
)

where docker >nul 2>&1
if not errorlevel 1 (
  echo [OK] Docker detectado ^(infra\docker-compose.yml disponivel^).
) else (
  echo [OPCIONAL] Docker nao instalado ^(opcional para conteineres^).
)
echo.

:: ----------------------------------------------------------------------------
:: 6. Compilar o Frontend (Vite build -> dist\) e Servidor Desktop (dist-server\)
:: ----------------------------------------------------------------------------
echo [6/8] Compilando frontend ^(dist\^) e servidor desktop ^(dist-server\^)...
call npm run build
if errorlevel 1 (
  echo [ERRO] Falha ao compilar o frontend. Verifique os logs acima.
  pause
  exit /b 1
)
call npm run build:server
if errorlevel 1 (
  echo [ERRO] Falha ao empacotar o servidor desktop em dist-server\server.cjs.
  pause
  exit /b 1
)
echo [OK] Frontend e servidor desktop compilados com sucesso.
echo.

:: ----------------------------------------------------------------------------
:: 7. Validar tipos e executar testes automatizados
:: ----------------------------------------------------------------------------
echo [7/8] Executando validacao de tipos e testes automatizados...
call npm run lint
if errorlevel 1 (
  echo [AVISO] Foram encontrados alertas na verificacao de tipos.
)
call npm test
if errorlevel 1 (
  echo [AVISO] Alguns testes automatizados falharam. Verifique a saida acima.
) else (
  echo [OK] Todos os testes automatizados passaram.
)
echo.

:: ----------------------------------------------------------------------------
:: 8. Instalar Electron + electron-builder e gerar .EXE e .MSI
:: ----------------------------------------------------------------------------
echo [8/8] Instalando empacotador Electron e gerando instaladores .EXE e .MSI...
if not exist "node_modules\electron" (
  echo Baixando Electron e electron-builder ^(apenas na primeira vez^)...
  call npm install --no-save electron electron-builder
  if errorlevel 1 goto :fail_electron
) else (
  if not exist "node_modules\electron-builder" (
    echo Baixando electron-builder...
    call npm install --no-save electron-builder
    if errorlevel 1 goto :fail_electron
  ) else (
    echo [OK] Electron e electron-builder ja estao instalados.
  )
)

echo.
echo Gerando Clinica-Integrada-Setup-1.0.0.exe ^(NSIS^) e Clinica-Integrada-1.0.0.msi ^(WiX^)...
echo Aguarde: o download dos binarios NSIS/WiX pode levar alguns minutos na primeira vez.
echo.
call npx electron-builder --config electron-builder.json --win nsis msi --x64
if errorlevel 1 goto :fail_pack

echo.
echo ============================================================================
echo   INSTALACAO E EMPACOTAMENTO CONCLUIDOS COM SUCESSO!
echo ============================================================================
echo   Arquivos gerados na pasta release\:
if exist "release\Clinica-Integrada-Setup-1.0.0.exe" (
  echo     [OK] release\Clinica-Integrada-Setup-1.0.0.exe
) else (
  echo     [AVISO] Nenhum arquivo .exe encontrado em release\.
)
if exist "release\Clinica-Integrada-1.0.0.msi" (
  echo     [OK] release\Clinica-Integrada-1.0.0.msi
) else (
  echo     [AVISO] Nenhum arquivo .msi encontrado em release\.
)
echo.
echo   Outros modos de uso:
echo     - Modo desenvolvimento: npm run dev
echo     - Modo producao:        set NODE_ENV=production ^&^& npx tsx server.ts
echo     - Endereco web local:   http://localhost:3000
echo ============================================================================
echo.

choice /C SN /M "Deseja abrir a pasta release com o .EXE e o .MSI agora?"
if not errorlevel 2 (
  start "" explorer "%CD%\release"
)
goto :end

:fail_npm
echo.
echo [ERRO] Falha ao instalar dependencias com npm.
echo        Verifique sua conexao com a internet e tente novamente.
pause
exit /b 1

:fail_electron
echo.
echo [ERRO] Falha ao baixar electron ou electron-builder.
echo        Verifique sua conexao com a internet/proxy e tente novamente.
pause
exit /b 1

:fail_pack
echo.
echo [ERRO] Falha ao gerar o .EXE ou o .MSI com o electron-builder.
echo        Verifique se ha espaco em disco e acesso a internet para baixar WiX/NSIS,
echo        ou tente executar novamente como usuario com permissao na pasta.
pause
exit /b 1

:end
endlocal
exit /b 0
