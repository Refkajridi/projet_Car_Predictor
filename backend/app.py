import os
os.environ["GIT_PYTHON_REFRESH"] = "quiet"
import warnings
warnings.filterwarnings("ignore")

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import pandas as pd
import mlflow
import mlflow.sklearn
from mlflow.tracking import MlflowClient

app = FastAPI(title="Car Price Predictor API")
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TACHE4_NOTEBOOK_PATH = os.path.join(PROJECT_ROOT, "notebooks", "tache4_random_forest_complet.ipynb")
DRIFT_REPORT_PATH = os.path.join(PROJECT_ROOT, "reports", "drift_report.html")
DRIFT_SUMMARY_PATH = os.path.join(PROJECT_ROOT, "reports", "data_drift_report.json")

# Allow requests from React Frontend (e.g. localhost:5173 / localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request payload model matches the React form
class CarFeatures(BaseModel):
    manufacturer: str
    year: int
    category: str
    color: str
    fuel: str
    engineVol: float
    gear: str
    cylinders: int
    mileage: int
    drive: str
    doors: str
    airbags: int
    leather: str
    wheel: str
    levy: float

class PredictRequest(BaseModel):
    features: CarFeatures
    model_name: str = "Random Forest"

loaded_models = {}

@app.on_event("startup")
def load_models():
    global loaded_models
    
    # Stratégie robuste : on charge tout fichier .pkl présent dans le backend 
    # (qui a été généré via notre train.py mis à jour)
    for file in os.listdir("."):
        if file.endswith(".pkl") and file != "best_model.pkl":
            name = file.replace(".pkl", "")
            try:
                loaded_models[name] = joblib.load(file)
                print(f"Loaded model: {name}")
            except Exception as e:
                print(f"Error loading {name}: {e}")

    # Fallback si rien n'est trouvé
    if not loaded_models:
        model_path = "best_model.pkl"
        if os.path.exists(model_path):
            loaded_models["Best Model (Fallback)"] = joblib.load(model_path)
            print("Loaded fallback model from best_model.pkl")
        else:
            print("Warning: No models found. Please train a model first so predictions can work.")

@app.get("/models")
def get_models():
    return {"models": list(loaded_models.keys())}

@app.post("/predict")
def predict_price(req: PredictRequest):
    if not loaded_models:
        raise HTTPException(status_code=503, detail="Model is not loaded. Train the model first using train.py.")
    
    selected_model_name = req.model_name
    if selected_model_name not in loaded_models:
        # Default to first if not exactly found
        selected_model_name = list(loaded_models.keys())[0]
        
    active_model = loaded_models[selected_model_name]
    
    # Convert incoming dict into a DataFrame
    input_data = pd.DataFrame([req.features.dict()])
    
    try:
        prediction = active_model.predict(input_data)
        # Assuming prediction[0] is the predicted price
        predicted_price = float(prediction[0])
        return {
            "price": predicted_price,
            "status": "success",
            "model_used": selected_model_name
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error in prediction: {str(e)}")

@app.get("/health")
def health_check():
    return {"status": "ok", "models_loaded": len(loaded_models)}

class TrainRequest(BaseModel):
    model_name: str

@app.post("/train")
def api_train(req: TrainRequest):
    try:
        # Import lazily to avoid circular imports if needed
        from train import train_models
        results = train_models(specific_model=req.model_name)
        
        if not results or req.model_name not in results:
            raise HTTPException(status_code=404, detail=f"Modèle {req.model_name} inconnu ou échoué.")
            
        # Reload the specific model into memory so it's instantly available
        file_path = f"{req.model_name}.pkl"
        if os.path.exists(file_path):
            global loaded_models
            loaded_models[req.model_name] = joblib.load(file_path)
            
        return {"status": "success", "metrics": results[req.model_name]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/tache4/notebook")
def get_tache4_notebook():
    if not os.path.exists(TACHE4_NOTEBOOK_PATH):
        raise HTTPException(status_code=404, detail="Notebook Tache 4 introuvable.")
    return FileResponse(
        TACHE4_NOTEBOOK_PATH,
        media_type="application/x-ipynb+json",
        filename="tache4_random_forest_complet.ipynb"
    )

@app.get("/tache4/analysis")
def get_tache4_analysis():
    try:
        from tache4_analysis import get_tache4_analysis_data
        data = get_tache4_analysis_data()
        return data
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error generating Tâche 4 analysis: {str(e)}")
@app.get("/drift/report")
def get_drift_report():
    if not os.path.exists(DRIFT_REPORT_PATH):
        raise HTTPException(status_code=404, detail="Rapport Data Drift introuvable. Lancez d'abord python backend/data_drift.py.")
    return FileResponse(
        DRIFT_REPORT_PATH,
        media_type="text/html",
        filename="drift_report.html"
    )

@app.get("/drift/summary")
def get_drift_summary():
    if not os.path.exists(DRIFT_SUMMARY_PATH):
        raise HTTPException(status_code=404, detail="Resume Data Drift introuvable. Lancez d'abord python backend/data_drift.py.")
    import json
    with open(DRIFT_SUMMARY_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

# Makefile Commands API
import subprocess
import json

class MakeCommand(BaseModel):
    command: str

AVAILABLE_COMMANDS = {
    "setup": "Installer les dépendances Python et npm",
    "train": "Entraîner les modèles ML",
    "register": "Enregistrer le meilleur modèle",
    "simulate-drift": "Simuler la déviation des données",
    "drift": "Analyser la déviation des données",
    "serve": "Servir le modèle avec MLflow",
    "test": "Exécuter les tests",
    "mlflow-ui": "Lancer l'interface MLflow",
    "pipeline": "Exécuter le pipeline complet"
}

@app.get("/makefile/commands")
def get_makefile_commands():
    """Retourne la liste des commandes disponibles du Makefile"""
    return {"commands": AVAILABLE_COMMANDS}

@app.post("/makefile/execute")
def execute_makefile_command(req: MakeCommand):
    """Exécute une commande du Makefile"""
    command = req.command
    
    if command not in AVAILABLE_COMMANDS:
        raise HTTPException(status_code=400, detail=f"Commande inconnue: {command}")
    
    try:
        # Utiliser 'make' ou fallback selon la plateforme
        result = subprocess.run(
            ["make", command],
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True,
            timeout=300  # 5 minutes timeout
        )
        
        return {
            "status": "completed",
            "command": command,
            "exit_code": result.returncode,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "success": result.returncode == 0
        }
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail=f"Commande '{command}' dépassée (timeout)")
    except FileNotFoundError:
        raise HTTPException(status_code=500, detail="Commande 'make' non trouvée. Installer GNU Make.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'exécution: {str(e)}")
