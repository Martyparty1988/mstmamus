@echo off
echo Killing any lingering node processes...
taskkill /F /IM node.exe /T 2>nul

echo Restoring critical source files...
node scripts/restore_build.cjs

echo Building application...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo Build failed.
    pause
    exit /b %ERRORLEVEL%
)

echo Deploying to Firebase...
call firebase deploy --only hosting
echo Done.
