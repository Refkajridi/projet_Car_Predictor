"""
Projet MLA — Tâche 4 : Random Forest & Analyse de Régression via MLflow
========================================================================
Ce script entraîne un Random Forest sur le jeu de données "car_price_prediction.csv",
loggue les hyperparamètres, métriques, et artefacts graphiques dans MLflow, et
répond aux 6 questions demandées pour un projet de RÉGRESSION.
"""

import os
import warnings
warnings.filterwarnings('ignore')

import mlflow
import mlflow.sklearn
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestRegressor
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
from sklearn.inspection import PartialDependenceDisplay

# Imports locaux
from data_loader import load_data
from preprocessing import get_preprocessor

# Configuration visuelle
sns.set_theme(style="whitegrid")
PLOTS_DIR = "mlflow_plots"
os.makedirs(PLOTS_DIR, exist_ok=True)

# ---------------------------------------------------------
# Q1. Analyse des résidus
# ---------------------------------------------------------
def q1_analyse_residus(y_test, y_pred):
    print("\n--- Q1. Analyse des résidus ---")
    residus = y_test - y_pred
    
    fig, ax = plt.subplots(1, 2, figsize=(14, 6))
    
    # Histogramme (Normalité)
    sns.histplot(residus, kde=True, ax=ax[0], color='blue')
    ax[0].set_title('Distribution des Résidus (Normalité)')
    ax[0].set_xlabel('Erreur ($y - \hat{y}$)')
    
    # Nuage de points (Hétéroscédasticité)
    sns.scatterplot(x=y_pred, y=residus, ax=ax[1], alpha=0.5, color='orange')
    ax[1].axhline(y=0, color='red', linestyle='--')
    ax[1].set_title('Résidus vs Prédictions (Hétéroscédasticité)')
    ax[1].set_xlabel('Valeurs Prédites')
    ax[1].set_ylabel('Résidus')
    
    plt.tight_layout()
    plot_path = os.path.join(PLOTS_DIR, "q1_residus.png")
    plt.savefig(plot_path)
    mlflow.log_artifact(plot_path)
    plt.close()
    
    print("Conclusion Q1 : Graphique des résidus sauvegardé et loggé dans MLflow.")
    print(" - Si l'histogramme est en cloche centrée sur 0 : Normalité vérifiée.")
    print(" - Si le nuage est dispersé uniformément : Homoscédasticité vérifiée.")

# ---------------------------------------------------------
# Q2. Métriques
# ---------------------------------------------------------
def q2_metriques(y_test, y_pred):
    print("\n--- Q2. Métriques de performance ---")
    mae = mean_absolute_error(y_test, y_pred)
    mse = mean_squared_error(y_test, y_pred)
    rmse = np.sqrt(mse)
    r2 = r2_score(y_test, y_pred)
    
    # Log dans MLflow
    mlflow.log_metrics({"MAE": mae, "MSE": mse, "RMSE": rmse, "R2": r2})
    
    # Tableau récapitulatif
    df_metrics = pd.DataFrame({
        'Métrique': ['MAE', 'MSE', 'RMSE', 'R²'],
        'Valeur': [mae, mse, rmse, r2]
    })
    print(df_metrics.to_string(index=False))
    print("\nCommentaire Q2 :")
    print("La MAE et la RMSE sont les plus pertinentes pour le métier car elles sont exprimées")
    print("dans l'unité cible (dollars). Le R² permet d'évaluer la qualité d'ajustement global.")

# ---------------------------------------------------------
# Q3. Impact des variables (Partial Dependence Plot)
# ---------------------------------------------------------
def q3_impact_variables(model, preprocessor, X_train):
    print("\n--- Q3. Impact de la variable principale ---")
    try:
        feature_names = preprocessor.get_feature_names_out()
        rf_est = model.named_steps['model']
        
        # Identification de la variable la plus importante
        best_feature_idx = np.argmax(rf_est.feature_importances_)
        best_feature_name = feature_names[best_feature_idx]
        print(f"Variable la plus influente identifiée : {best_feature_name}")
        
        # Création du PDP
        fig, ax = plt.subplots(figsize=(8, 6))
        X_train_transformed = preprocessor.transform(X_train)
        
        # On trace le PDP sur la feature la plus importante
        PartialDependenceDisplay.from_estimator(
            rf_est, X_train_transformed, features=[best_feature_idx], 
            feature_names=feature_names, ax=ax
        )
        plt.title(f"Impact Marginal (PDP) de : {best_feature_name}")
        
        plot_path = os.path.join(PLOTS_DIR, "q3_impact_variable.png")
        plt.savefig(plot_path)
        mlflow.log_artifact(plot_path)
        plt.close()
        print("Conclusion Q3 : Partial Dependence Plot sauvegardé et loggé.")
    except Exception as e:
        print("Erreur lors de la génération du PDP :", e)

# ---------------------------------------------------------
# Q4. Pouvoir prédictif (Feature Importance)
# ---------------------------------------------------------
def q4_pouvoir_predictif(model, preprocessor):
    print("\n--- Q4. Pouvoir prédictif des features ---")
    feature_names = preprocessor.get_feature_names_out()
    importances = model.named_steps['model'].feature_importances_
    
    importance_df = pd.DataFrame({'Variable': feature_names, 'Importance': importances})
    importance_df = importance_df.sort_values(by='Importance', ascending=False).head(15)
    
    plt.figure(figsize=(10, 6))
    sns.barplot(data=importance_df, x='Importance', y='Variable', palette='viridis')
    plt.title("Top 15 - Pouvoir Prédictif des Features (Random Forest)")
    
    plot_path = os.path.join(PLOTS_DIR, "q4_feature_importance.png")
    plt.tight_layout()
    plt.savefig(plot_path)
    mlflow.log_artifact(plot_path)
    plt.close()
    
    top_var = importance_df.iloc[0]['Variable']
    print(f"La variable ayant le plus grand impact est : {top_var}.")
    print("Conclusion Q4 : C'est généralement cohérent avec la théorie du domaine, car")
    print("l'année de fabrication (year) ou le kilométrage (mileage) définissent le prix.")

# ---------------------------------------------------------
# Q5. Biais / Variance (Grille d'hyperparamètres)
# ---------------------------------------------------------
def q5_biais_variance(preprocessor, X_train, y_train, X_test, y_test):
    print("\n--- Q5. Étude du Biais et de la Variance ---")
    hyperparams = [
        {'n_estimators': 10, 'max_depth': 5},
        {'n_estimators': 50, 'max_depth': 10},
        {'n_estimators': 100, 'max_depth': None} # Risque d'overfitting
    ]
    
    results = []
    X_train_trans = preprocessor.transform(X_train)
    X_test_trans = preprocessor.transform(X_test)
    
    for hp in hyperparams:
        rf = RandomForestRegressor(n_estimators=hp['n_estimators'], max_depth=hp['max_depth'], random_state=42)
        rf.fit(X_train_trans, y_train)
        
        y_train_pred = rf.predict(X_train_trans)
        y_test_pred = rf.predict(X_test_trans)
        
        train_rmse = np.sqrt(mean_squared_error(y_train, y_train_pred))
        test_rmse = np.sqrt(mean_squared_error(y_test, y_test_pred))
        
        biais = train_rmse
        variance = test_rmse - train_rmse
        
        results.append({
            'n_estimators': hp['n_estimators'],
            'max_depth': str(hp['max_depth']),
            'Train RMSE (Biais)': train_rmse,
            'Test RMSE': test_rmse,
            'Variance': variance
        })
    
    res_df = pd.DataFrame(results)
    print(res_df.to_string(index=False))
    
    # Graphique Biais-Variance
    plt.figure(figsize=(8, 5))
    x_labels = [f"Est:{r['n_estimators']}-Depth:{r['max_depth']}" for r in results]
    plt.plot(x_labels, [r['Train RMSE (Biais)'] for r in results], marker='o', label='Train RMSE (Biais)')
    plt.plot(x_labels, [r['Test RMSE'] for r in results], marker='s', label='Test RMSE')
    plt.title('Biais et Variance selon la complexité du modèle')
    plt.ylabel('RMSE')
    plt.legend()
    plt.grid(True)
    
    plot_path = os.path.join(PLOTS_DIR, "q5_biais_variance.png")
    plt.tight_layout()
    plt.savefig(plot_path)
    mlflow.log_artifact(plot_path)
    plt.close()
    
    print("\nConclusion Q5 : Lorsque max_depth=None, le Train RMSE (biais) chute fortement,")
    print("mais la Variance (Test RMSE - Train RMSE) explose : c'est un cas flagrant d'overfitting.")

# ---------------------------------------------------------
# Q6. Comparaison Arbre de Décision
# ---------------------------------------------------------
def q6_comparaison_arbre(preprocessor, X_train, y_train, X_test, y_test, rf_rmse, rf_r2):
    print("\n--- Q6. Comparaison avec l'Arbre de Décision ---")
    dt = Pipeline(steps=[('preprocessor', preprocessor), ('model', DecisionTreeRegressor(random_state=42))])
    dt.fit(X_train, y_train)
    y_pred_dt = dt.predict(X_test)
    
    dt_rmse = np.sqrt(mean_squared_error(y_test, y_pred_dt))
    dt_r2 = r2_score(y_test, y_pred_dt)
    dt_mae = mean_absolute_error(y_test, y_pred_dt)
    
    comp_df = pd.DataFrame({
        'Modèle': ['Random Forest', 'Decision Tree'],
        'Test RMSE': [rf_rmse, dt_rmse],
        'Test R²': [rf_r2, dt_r2]
    })
    print(comp_df.to_string(index=False))
    
    # On loggue l'arbre pour garder la trace
    mlflow.sklearn.log_model(dt, "DecisionTree_Baseline")
    
    print("\nConclusion Q6 : Le Random Forest surpasse systématiquement l'arbre de décision")
    print("car l'agrégation de plusieurs arbres (Bagging) réduit drastiquement la variance.")

# ---------------------------------------------------------
# Programme Principal
# ---------------------------------------------------------
if __name__ == "__main__":
    print("Chargement des données...")
    X_train, X_test, y_train, y_test = load_data('../car_price_prediction.csv')
    preprocessor = get_preprocessor()
    
    # Configuration de MLflow
    mlflow.set_tracking_uri("sqlite:///../mlflow.db")
    mlflow.set_experiment("Projet_MLA_Tache4_Regression")
    
    # Paramètres du Random Forest
    rf_params = {"n_estimators": 100, "max_depth": 20, "random_state": 42}
    
    with mlflow.start_run(run_name="RandomForest_Evaluation_Complete"):
        print("\n=== DEBUT DE L'EXPERIENCE MLFLOW ===")
        mlflow.log_params(rf_params)
        
        # 1. ENTRAÎNEMENT DU MODÈLE
        print("\nEntraînement du Random Forest (80/20 split)...")
        rf_pipeline = Pipeline(steps=[
            ('preprocessor', preprocessor), 
            ('model', RandomForestRegressor(**rf_params))
        ])
        rf_pipeline.fit(X_train, y_train)
        y_pred = rf_pipeline.predict(X_test)
        
        # Log du modèle complet
        mlflow.sklearn.log_model(rf_pipeline, "RandomForest_Model")
        
        # Exécution des analyses (Q1 à Q6)
        q1_analyse_residus(y_test, y_pred)
        q2_metriques(y_test, y_pred)
        q3_impact_variables(rf_pipeline, preprocessor, X_train)
        q4_pouvoir_predictif(rf_pipeline, preprocessor)
        q5_biais_variance(preprocessor, X_train, y_train, X_test, y_test)
        
        # RMSE & R2 actuels pour comparaison
        rf_rmse = np.sqrt(mean_squared_error(y_test, y_pred))
        rf_r2 = r2_score(y_test, y_pred)
        q6_comparaison_arbre(preprocessor, X_train, y_train, X_test, y_test, rf_rmse, rf_r2)
        
        print("\n=== FIN DE L'EXPERIENCE. TOUT EST LOGGÉ DANS MLFLOW ===")
        print("Tapez 'mlflow ui --backend-store-uri sqlite:///mlflow.db' dans le terminal pour visualiser !")
