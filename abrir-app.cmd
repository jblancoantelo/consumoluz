@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Consumo Luz

echo.
echo   Consumo Luz - servidor local
echo   -----------------------------
echo.

if not exist "node_modules" (
  echo   Falta instalar las dependencias.
  echo   Ejecuta primero:  npm install
  echo.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo   Generando la aplicacion por primera vez...
  call npm.cmd run build
  if errorlevel 1 (
    echo.
    echo   No se pudo compilar. Revisa los mensajes de arriba.
    pause
    exit /b 1
  )
)

echo   Abriendo la aplicacion en el navegador.
echo   Para detenerla, cierra esta ventana.
echo.

call npm.cmd run preview -- --open --port 4173

echo.
echo   El servidor se ha detenido.
pause
