import os
os.environ["GIT_PYTHON_REFRESH"] = "quiet"

import warnings
warnings.filterwarnings("ignore")

import argparse
import mlflow
import mlflow.sklearn
import numpy as np
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LinearRegression
from sklearn.svm import SVR
from sklearn.ensemble import AdaBoostRegressor, RandomForestRegressor
from xgboost import XGBRegressor
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import joblib

from data_loader import load_data
from preprocessing import get_preprocessor

def train_models(specific_model=None):
    # Migration to sqlite database for tracking backend to fix the MLflow deprecation warning
    mlflow.set_tracking_uri("sqlite:///../mlflow.db")
    mlflow.set_experiment("Car_Price_Prediction")

    X_train, X_test, y_train, y_test = load_data('../car_price_prediction.csv')
    if X_train.empty:
        print("No data available to train. Exiting...")
        return {}

    preprocessor = get_preprocessor()

    models = {
        "Linear Regression": LinearRegression(),
        "SVR": SVR(),
        "Random Forest": RandomForestRegressor(n_estimators=100, random_state=42),
        "AdaBoost": AdaBoostRegressor(n_estimators=100, learning_rate=0.05, random_state=42),
        "XGBoost": XGBRegressor(n_estimators=100, random_state=42)
    }
    
    if specific_model and specific_model in models:
        modelsToTrain = {specific_model: models[specific_model]}
    else:
        modelsToTrain = models

    best_model = None
    best_r2 = -float("inf")
    best_model_name = ""
    
    results_dict = {}

    for name, model in modelsToTrain.items():
        with mlflow.start_run(run_name=name):
            print(f"Training {name}...")
            
            pipeline = Pipeline(steps=[('preprocessor', preprocessor), ('model', model)])
            pipeline.fit(X_train, y_train)
            
            preds = pipeline.predict(X_test)
            r2 = r2_score(y_test, preds)
            rmse = np.sqrt(mean_squared_error(y_test, preds))
            mae = mean_absolute_error(y_test, preds)
            
            mlflow.log_metric("r2", r2)
            mlflow.log_metric("rmse", rmse)
            mlflow.log_metric("mae", mae)
            mlflow.sklearn.log_model(pipeline, "model")
            
            # Save a copy as PKL for simple FastAPI loading
            joblib.dump(pipeline, f"{name}.pkl")
            
            results_dict[name] = {"r2": r2, "rmse": rmse, "mae": mae}
            
            print(f"{name} R2 Score: {r2:.3f}")
            if r2 > best_r2:
                best_r2 = r2
                best_model = pipeline
                best_model_name = name

    print(f"\nBest model: {best_model_name} with R2: {best_r2:.3f}")
    
    # Save best model to disk for the app API, only if full training
    if not specific_model:
        model_path = "best_model.pkl"
        if best_model:
            joblib.dump(best_model, model_path)
            print(f"Saved best model to {model_path}")
            
    return results_dict

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--retrain", action="store_true", help="Relance l'entrainement complet.")
    parser.parse_args()
    train_models()
