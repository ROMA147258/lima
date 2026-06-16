@echo off
title GeoLima - Ejecutador App Movil
color 0b

echo ========================================================
echo          Verificando Dependencias de GeoLima App Movil
echo ========================================================
echo.

cd movil
if exist node_modules (
    echo [+] Dependencias de App Movil encontradas. Omitiendo instalacion.
) else (
    echo [!] Dependencias de App Movil NO encontradas. Instalando...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] No se pudieron instalar las dependencias de la app movil.
        pause
        exit /b
    )
)

echo.
echo ========================================================
echo    Iniciando Servidor Vite de la App Movil...
echo ========================================================
echo.

:: Iniciar la App Movil con Vite en puerto 517 accesible en localhost
npx vite --host 0.0.0.0 --port 5170
