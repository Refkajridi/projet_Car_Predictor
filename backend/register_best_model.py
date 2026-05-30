import os

import mlflow
from mlflow.tracking import MlflowClient


TRACKING_URI = "sqlite:///../mlflow.db"
EXPERIMENT_NAME = "Car_Price_Prediction"
REGISTERED_MODEL_NAME = "car_price_best_model"
MIN_R2_FOR_PRODUCTION = 0.80


def main():
    mlflow.set_tracking_uri(TRACKING_URI)
    client = MlflowClient()

    experiment = client.get_experiment_by_name(EXPERIMENT_NAME)
    if experiment is None:
        raise RuntimeError(f"Experience MLflow introuvable: {EXPERIMENT_NAME}")

    runs = client.search_runs(
        [experiment.experiment_id],
        order_by=["metrics.r2 DESC"],
        max_results=1,
    )
    if not runs:
        raise RuntimeError("Aucun run MLflow trouve. Lancez d'abord l'entrainement.")

    best_run = runs[0]
    best_r2 = best_run.data.metrics.get("r2", 0)
    if best_r2 < MIN_R2_FOR_PRODUCTION:
        raise RuntimeError(
            f"R2 trop faible pour la Production: {best_r2:.4f} < {MIN_R2_FOR_PRODUCTION:.2f}"
        )

    model_uri = f"runs:/{best_run.info.run_id}/model"
    try:
        client.get_registered_model(REGISTERED_MODEL_NAME)
    except Exception:
        client.create_registered_model(REGISTERED_MODEL_NAME)

    model_version = mlflow.register_model(model_uri, REGISTERED_MODEL_NAME)

    client.set_model_version_tag(
        REGISTERED_MODEL_NAME,
        model_version.version,
        "source_run_id",
        best_run.info.run_id,
    )

    client.transition_model_version_stage(
        name=REGISTERED_MODEL_NAME,
        version=model_version.version,
        stage="Production",
        archive_existing_versions=True,
    )

    print(
        f"Modele enregistre en Production: {REGISTERED_MODEL_NAME} "
        f"v{model_version.version} avec R2={best_r2:.4f}"
    )


if __name__ == "__main__":
    os.environ["GIT_PYTHON_REFRESH"] = "quiet"
    main()
