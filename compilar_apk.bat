@echo off
title GeoLima - Compilador APK
color 0a

echo ========================================================
echo          Iniciando Compilacion de GeoLima App Movil
echo ========================================================
echo.

:: Guardar la ruta del directorio raiz
set ROOT_DIR=%~dp0

:: 1. Ir al directorio movil y construir assets web
echo [+] Entrando a la carpeta movil y construyendo recursos web (Vite build)...
cd /d "%ROOT_DIR%movil"
if %errorlevel% neq 0 (
    echo [ERROR] No se pudo acceder a la carpeta movil.
    goto error
)

call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Fallo la construccion de los recursos web con Vite.
    goto error
)
echo.

:: 2. Sincronizar recursos con Capacitor
echo [+] Sincronizando recursos web con Capacitor Android...
call npx cap sync
if %errorlevel% neq 0 (
    echo [ERROR] Fallo la sincronizacion de Capacitor.
    goto error
)
echo.

:: 3. Compilar APK usando JDK 17
echo [+] Configurando JAVA_HOME para usar JDK 17 y compilando APK (Gradlew)...
set JAVA_HOME=C:\Program Files\Java\jdk-17.0.18
cd android
if %errorlevel% neq 0 (
    echo [ERROR] No se pudo acceder a la carpeta android.
    goto error
)

call gradlew.bat assembleDebug
if %errorlevel% neq 0 (
    echo [ERROR] Fallo la compilacion del APK con Gradle.
    goto error
)
echo.

:: 4. Copiar APK generado a la raiz
echo [+] Copiando APK generado a la raiz del proyecto como geolima.apk...
copy /y "app\build\outputs\apk\debug\app-debug.apk" "%ROOT_DIR%geolima.apk"
if %errorlevel% neq 0 (
    echo [ERROR] No se pudo copiar el archivo geolima.apk a la raiz.
    goto error
)
echo.

echo ========================================================
echo   [OK] Compilacion completada: geolima.apk esta listo!
echo ========================================================
echo.
pause
exit /b 0

:error
echo.
echo ========================================================
echo   [ERROR] Hubo un fallo en la compilacion de la app.
echo ========================================================
echo.
pause
exit /b 1
