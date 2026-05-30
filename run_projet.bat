@echo off
chcp 65001 >nul
echo ===========================================
echo   Démarrage du Projet ML - Prédiction Voiture
echo ===========================================
echo.

cd /d "%~dp0\backend"

echo [1/4] Installation des dépendances Python...
pip install -r requirements.txt

echo.
echo [2/4] Entraînement des modèles sur le dataset voitures (dataset de secours créé seulement si le CSV est absent)...
python train.py

echo.
echo [3/4] Lancement de l'API Backend (FastAPI)...
start "FastAPI Backend - Port 8000" cmd /k "uvicorn app:app --reload --port 8000"

cd /d "%~dp0"

echo [4/4] Lancement du Frontend (React Vite)...
start "React Frontend - Vite" cmd /k "npm run dev"

echo.
echo ===========================================
echo   ✅ Le projet est en cours d'exécution !
echo.
echo   - Le Backend tourne dans une fenêtre noire (Port 8000).
echo   - Le Frontend tourne dans une autre fenêtre. Allez sur http://localhost:5173 
echo ===========================================
pause
