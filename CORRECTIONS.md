## 🔧 Corrections Makefile et Data Drift

### ✅ Problèmes corrigés

#### 1. **Makefile** (`/Makefile`)
- ❌ **Avant** : Commande `drift` avec chemins relatifs incorrects
  ```makefile
  drift:
      cd backend && python data_drift.py --reference ../reports/reference_data.csv --current ../reports/production_drifted.csv
  ```
- ✅ **Après** : Chemins simplifiés (gérés par le script Python)
  ```makefile
  drift:
      cd backend && python data_drift.py
  ```
- ✅ Ajout de cible `.PHONY` pour toutes les commandes
- ✅ Ajout d'une commande `clean` pour nettoyer les rapports

#### 2. **data_drift.py** (`/backend/data_drift.py`)
- ❌ **Avant** : Chemin MLflow relatif incorrect
  ```python
  mlflow.set_tracking_uri("sqlite:///../mlflow.db")
  ```
- ✅ **Après** : Chemin absolu correct
  ```python
  mlflow_uri = f"sqlite:///{PROJECT_ROOT / 'mlflow.db'}"
  mlflow.set_tracking_uri(mlflow_uri)
  ```

- ❌ **Avant** : Chemin subprocess incorrect pour retraining
  ```python
  subprocess.run(["python", "train.py"], check=True)
  ```
- ✅ **Après** : Chemin correct avec cwd spécifié
  ```python
  subprocess.run(["python", "train.py"], cwd=str(PROJECT_ROOT / "backend"), check=True)
  ```

#### 3. **app.py** (`/backend/app.py`)
- ✅ Amélioration gestion erreur `make` non trouvé
- ✅ Meilleur message d'erreur pour timeout

### 🚀 Utilisation

**Executer via Makefile :**
```bash
make train
make drift
make pipeline
```

**Executer via API (interface web) :**
- Aller dans "Makefile Manager" (sidebar)
- Cliquer sur le bouton "Exécuter"
- Les logs s'affichent en temps réel

### 📝 Notes
- Les chemins sont maintenant gérés correctement avec `PROJECT_ROOT`
- Le data drift génère automatiquement les fichiers de référence si nécessaire
- Le pipeline peut être lancé en une commande : `make pipeline`
