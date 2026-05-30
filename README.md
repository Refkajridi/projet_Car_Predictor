# Projet ML - Prediction du prix des voitures

Ce projet construit une application complete de prediction du prix des voitures a partir du fichier `car_price_prediction.csv`.

Il contient :

- un backend FastAPI pour entrainer, charger et interroger les modeles ;
- un frontend React/Vite pour visualiser les resultats et lancer les predictions ;
- un suivi MLflow des experiences ;
- une analyse Random Forest pour les metriques, les residus, l'importance des variables, le biais/variance et la comparaison avec un arbre de decision.
- un notebook complet de Tache 4 range dans `notebooks/tache4_random_forest_complet.ipynb` et accessible depuis la page Tache 4 de l'application.

## Dataset utilise

Le dataset principal est `car_price_prediction.csv`.

La variable cible est `Price`. Les variables explicatives representent les caracteristiques d'une voiture, par exemple :

- `manufacturer`
- `year`
- `category`
- `fuel`
- `engineVol`
- `mileage`
- `gear`
- `drive`
- `airbags`

Les scripts d'analyse inutilises ont ete retires pour garder une coherence totale avec le sujet : prediction du prix des voitures.

## Lancement rapide

Depuis la racine du projet, executer :

```bat
run_projet.bat
```

Ce script installe les dependances Python, entraine les modeles, lance l'API FastAPI puis le frontend React.

## Commandes utiles

Backend :

```bash
cd backend
python train.py
python evaluate.py
python tache4_rf_mlflow.py
uvicorn app:app --reload --port 8000
```

Frontend :

```bash
npm install
npm run dev
npm run build
```

## Automatisation CI/CD locale

Le projet contient un `Makefile` qui orchestre les principales etapes MLOps :

```bash
make setup
make train
make register
make simulate-drift
make drift
make test
make pipeline
```

- `setup` installe les dependances backend et frontend.
- `train` entraine les modeles et enregistre les metriques dans MLflow.
- `register` selectionne le meilleur run selon le R2 et le place en Production dans le Model Registry.
- `simulate-drift` cree un jeu de production artificiellement drifte a partir du dataset.
- `drift` genere les rapports Evidently/KS/PSI et declenche le reentrainement si le drift est critique.
- `test` verifie les endpoints principaux de l'API locale.
- `pipeline` enchaine entrainement, enregistrement, detection du drift et tests.

Un hook Git `pre-commit` est aussi fourni dans `.git/hooks/pre-commit`. Il refuse le commit si le meilleur modele MLflow a un R2 inferieur a `0.80`.

## Detection du Data Drift

Le script `backend/simulate_drift.py` cree deux fichiers :

- `reports/reference_data.csv`
- `reports/production_drifted.csv`

Il simule un drift en modifiant les deux premieres variables numeriques avec un decalage de moyenne et du bruit.

Le script `backend/data_drift.py` genere ensuite un controle complet :

- rapport Evidently HTML si `evidently` est installe ;
- score PSI par feature ;
- KS-test par variable numerique ;
- logging des resultats dans MLflow ;
- declenchement automatique du reentrainement si le drift depasse le seuil critique.

Les rapports sont generes dans :

- `reports/data_drift_report.json`
- `reports/data_drift_report.md`
- `reports/drift_report.html`
- `reports/ks_drift_results.csv`

Commandes :

```bash
make simulate-drift
make drift
```

Pour comparer avec un nouveau fichier reel :

```bash
cd backend
python data_drift.py --reference ../car_price_prediction.csv --current ../nouveau_fichier.csv
```

Interpretation du PSI :

- `PSI < 0.10` : pas de drift important.
- `0.10 <= PSI < 0.20` : drift modere a surveiller.
- `PSI >= 0.20` : drift important, verification ou reentrainement recommande.

Seuils automatiques :

- drift share > `30%` : reentrainement automatique avec `python train.py`.
- drift share > `15%` : avertissement sans reentrainement.
- drift share <= `15%` : modele considere stable.

## Modeles

Les modeles compares sont :

- Linear Regression
- SVR
- Random Forest
- AdaBoost
- XGBoost

Le meilleur modele est sauvegarde dans `backend/best_model.pkl`, et les modeles entraines sont exposes par l'API pour les predictions.
