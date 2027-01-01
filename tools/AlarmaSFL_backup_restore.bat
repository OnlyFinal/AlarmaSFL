@echo off
setlocal
set "PACKAGE=com.onlyfinal.alarmasfl"
set "BACKUP=AlarmaSFL-data-backup.tar"
set "REMOTE=/data/local/tmp/AlarmaSFL-data-backup.tar"

if /I "%~1"=="backup" goto :backup
if /I "%~1"=="restore" goto :restore

echo.
echo Alarma SFL - copia de seguridad de datos
echo.
echo Uso:
echo   %~nx0 backup   - guarda los datos de la app en %BACKUP%
echo   %~nx0 restore  - restaura los datos despues de instalar la nueva APK
echo.
echo Requisitos: ADB en PATH, depuracion USB activada y el telefono autorizado.
exit /b 1

:check_adb
adb get-state 1>nul 2>nul
if errorlevel 1 (
  echo ERROR: ADB no detecta un telefono autorizado.
  echo Comprueba el cable USB, activa Depuracion USB y acepta el aviso del telefono.
  exit /b 1
)
exit /b 0

:backup
call :check_adb
if errorlevel 1 exit /b 1
echo Cerrando Alarma SFL...
adb shell am force-stop %PACKAGE%
echo Copiando datos privados de la app...
adb exec-out run-as %PACKAGE% tar -cf - . > "%BACKUP%"
if errorlevel 1 (
  del "%BACKUP%" 2>nul
  echo ERROR: no se pudo leer el almacenamiento privado.
  echo Esta copia requiere que la APK instalada sea la compilacion debug original.
  exit /b 1
)
for %%F in ("%BACKUP%") do if %%~zF LSS 100 (
  del "%BACKUP%" 2>nul
  echo ERROR: la copia resulto vacia o incompleta.
  exit /b 1
)
echo.
echo Copia creada: %BACKUP%
echo No la borres. Instala la nueva APK y despues ejecuta:
echo   %~nx0 restore
exit /b 0

:restore
if not exist "%BACKUP%" (
  echo ERROR: no existe %BACKUP% en esta carpeta.
  exit /b 1
)
call :check_adb
if errorlevel 1 exit /b 1
echo Cerrando Alarma SFL...
adb shell am force-stop %PACKAGE%
echo Enviando copia al telefono...
adb push "%BACKUP%" %REMOTE% >nul
if errorlevel 1 (
  echo ERROR: no se pudo copiar el archivo al telefono.
  exit /b 1
)
echo Restaurando preferencias, alarmas e historial...
adb shell "cat %REMOTE% | run-as %PACKAGE% tar -xf -"
if errorlevel 1 (
  echo ERROR: la restauracion fallo. No borres la copia de seguridad.
  adb shell rm %REMOTE%
  exit /b 1
)
adb shell rm %REMOTE%
echo.
echo Restauracion terminada. Abre Alarma SFL y comprueba tus datos.
exit /b 0
