import argparse
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import pandas as pd
import mlflow
from sklearn.model_selection import train_test_split

try:
    from scipy import stats
    HAS_SCIPY = True
except Exception:
    HAS_SCIPY = False

try:
    from evidently.report import Report
    from evidently.metric_preset import DataDriftPreset, DataQualityPreset
    from evidently.metrics import DatasetDriftMetric
    HAS_EVIDENTLY = True
except Exception:
    HAS_EVIDENTLY = False


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATASET = PROJECT_ROOT / "car_price_prediction.csv"
DEFAULT_REPORT_DIR = PROJECT_ROOT / "reports"
TARGET_COLUMN = "Price"
DRIFT_WARNING_THRESHOLD = 0.10
DRIFT_ALERT_THRESHOLD = 0.20
RETRAIN_THRESHOLD = 0.30
WARN_THRESHOLD = 0.15


def safe_ratio(expected, actual):
    expected = np.where(expected == 0, 1e-6, expected)
    actual = np.where(actual == 0, 1e-6, actual)
    return (actual - expected) * np.log(actual / expected)


def numeric_psi(reference, current, bins=10):
    ref = pd.to_numeric(reference, errors="coerce").dropna()
    cur = pd.to_numeric(current, errors="coerce").dropna()

    if ref.empty or cur.empty:
        return 0.0

    quantiles = np.linspace(0, 1, bins + 1)
    edges = np.unique(np.quantile(ref, quantiles))

    if len(edges) < 3:
        return 0.0

    edges[0] = -np.inf
    edges[-1] = np.inf

    ref_counts = pd.cut(ref, bins=edges, include_lowest=True).value_counts(sort=False)
    cur_counts = pd.cut(cur, bins=edges, include_lowest=True).value_counts(sort=False)

    ref_dist = ref_counts.to_numpy(dtype=float) / max(len(ref), 1)
    cur_dist = cur_counts.to_numpy(dtype=float) / max(len(cur), 1)
    return float(np.sum(safe_ratio(ref_dist, cur_dist)))


def categorical_psi(reference, current):
    ref = reference.fillna("missing").astype(str)
    cur = current.fillna("missing").astype(str)
    categories = sorted(set(ref.unique()).union(set(cur.unique())))

    if not categories:
        return 0.0

    ref_dist = ref.value_counts(normalize=True).reindex(categories, fill_value=0).to_numpy()
    cur_dist = cur.value_counts(normalize=True).reindex(categories, fill_value=0).to_numpy()
    return float(np.sum(safe_ratio(ref_dist, cur_dist)))


def drift_status(score):
    if score >= DRIFT_ALERT_THRESHOLD:
        return "ALERTE"
    if score >= DRIFT_WARNING_THRESHOLD:
        return "ATTENTION"
    return "OK"


def load_reference_and_current(reference_path, current_path=None):
    reference_df = pd.read_csv(reference_path)

    if current_path:
        current_df = pd.read_csv(current_path)
        return reference_df, current_df

    reference_df, current_df = train_test_split(
        reference_df,
        test_size=0.25,
        random_state=42,
        shuffle=True,
    )
    return reference_df, current_df


def build_report(reference_df, current_df):
    common_columns = [
        col for col in reference_df.columns
        if col in current_df.columns and col != TARGET_COLUMN
    ]

    features = []
    for column in common_columns:
        if pd.api.types.is_numeric_dtype(reference_df[column]):
            score = numeric_psi(reference_df[column], current_df[column])
            feature_type = "numerique"
        else:
            score = categorical_psi(reference_df[column], current_df[column])
            feature_type = "categorique"

        features.append({
            "feature": column,
            "type": feature_type,
            "psi": round(score, 6),
            "status": drift_status(score),
        })

    features = sorted(features, key=lambda item: item["psi"], reverse=True)
    max_psi = max((item["psi"] for item in features), default=0)
    alert_features = [item for item in features if item["status"] == "ALERTE"]
    warning_features = [item for item in features if item["status"] == "ATTENTION"]

    return {
        "reference_rows": int(len(reference_df)),
        "current_rows": int(len(current_df)),
        "metric": "PSI",
        "thresholds": {
            "attention": DRIFT_WARNING_THRESHOLD,
            "alerte": DRIFT_ALERT_THRESHOLD,
        },
        "global_status": drift_status(max_psi),
        "max_psi": round(float(max_psi), 6),
        "alert_count": len(alert_features),
        "warning_count": len(warning_features),
        "features": features,
    }


def write_markdown_report(report, output_path):
    lines = [
        "# Rapport Data Drift",
        "",
        f"- Statut global : **{report['global_status']}**",
        f"- Lignes reference : {report['reference_rows']}",
        f"- Lignes courant : {report['current_rows']}",
        f"- Score PSI max : {report['max_psi']}",
        "",
        "| Variable | Type | PSI | Statut |",
        "|---|---:|---:|---|",
    ]

    for item in report["features"]:
        lines.append(
            f"| {item['feature']} | {item['type']} | {item['psi']} | {item['status']} |"
        )

    output_path.write_text("\n".join(lines), encoding="utf-8")


def write_fallback_html_report(report, ks_results, output_path):
    rows = "\n".join(
        f"<tr><td>{item['feature']}</td><td>{item['type']}</td>"
        f"<td>{item['psi']}</td><td>{item['status']}</td></tr>"
        for item in report["features"]
    )
    ks_rows = "\n".join(
        f"<tr><td>{item['feature']}</td><td>{item['ks_stat']}</td>"
        f"<td>{item['p_value']}</td><td>{item['drifted']}</td></tr>"
        for item in ks_results
    )

    html = f"""<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Rapport Data Drift</title>
  <style>
    body {{ font-family: Arial, sans-serif; margin: 32px; color: #172033; }}
    h1, h2 {{ color: #1f2a44; }}
    .badge {{ display: inline-block; padding: 8px 12px; border-radius: 6px; background: #fee2e2; color: #991b1b; font-weight: 700; }}
    .summary {{ display: grid; grid-template-columns: repeat(4, minmax(120px, 1fr)); gap: 12px; margin: 24px 0; }}
    .card {{ border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; background: #f9fafb; }}
    .label {{ color: #6b7280; font-size: 12px; text-transform: uppercase; }}
    .value {{ font-size: 22px; font-weight: 700; margin-top: 6px; }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 12px; }}
    th, td {{ border: 1px solid #e5e7eb; padding: 8px 10px; text-align: left; }}
    th {{ background: #f3f4f6; }}
    .note {{ background: #fff7ed; border: 1px solid #fed7aa; padding: 12px; border-radius: 8px; margin-top: 16px; }}
  </style>
</head>
<body>
  <h1>Rapport Data Drift</h1>
  <span class="badge">Statut global : {report['global_status']}</span>
  <div class="summary">
    <div class="card"><div class="label">Reference</div><div class="value">{report['reference_rows']}</div></div>
    <div class="card"><div class="label">Production</div><div class="value">{report['current_rows']}</div></div>
    <div class="card"><div class="label">PSI max</div><div class="value">{report['max_psi']}</div></div>
    <div class="card"><div class="label">Features en alerte</div><div class="value">{report['alert_count']}</div></div>
  </div>
  <div class="note">
    Evidently est installe, mais la version disponible n'est pas compatible avec Python 3.14.
    Ce rapport HTML local reprend les resultats PSI et KS-test du pipeline.
  </div>
  <h2>PSI par variable</h2>
  <table>
    <thead><tr><th>Variable</th><th>Type</th><th>PSI</th><th>Statut</th></tr></thead>
    <tbody>{rows}</tbody>
  </table>
  <h2>KS-test par variable numerique</h2>
  <table>
    <thead><tr><th>Variable</th><th>KS stat</th><th>p-value</th><th>Driftee</th></tr></thead>
    <tbody>{ks_rows}</tbody>
  </table>
</body>
</html>
"""
    output_path.write_text(html, encoding="utf-8")


def safe_metric_name(name):
    return re.sub(r"[^a-zA-Z0-9_]", "_", name)


def run_evidently(reference_df, current_df, output_dir):
    if not HAS_EVIDENTLY:
        return None

    html_path = output_dir / "drift_report.html"

    report = Report(metrics=[DataDriftPreset(), DataQualityPreset()])
    report.run(reference_data=reference_df, current_data=current_df)
    report.save_html(str(html_path))

    score_report = Report(metrics=[DatasetDriftMetric()])
    score_report.run(reference_data=reference_df, current_data=current_df)
    result = score_report.as_dict()
    metric_result = result["metrics"][0]["result"]

    return {
        "html_path": html_path,
        "drift_share": float(metric_result.get("drift_share", 0)),
        "dataset_drift": bool(metric_result.get("dataset_drift", False)),
        "drifted_columns": int(metric_result.get("number_of_drifted_columns", 0)),
        "total_columns": int(metric_result.get("number_of_columns", len(reference_df.columns))),
    }


def run_ks_test(reference_df, current_df, output_dir):
    numeric_columns = [
        col for col in reference_df.select_dtypes(include="number").columns
        if col in current_df.columns
    ]
    results = []

    for col in numeric_columns:
        ref = reference_df[col].dropna()
        cur = current_df[col].dropna()
        if ref.empty or cur.empty:
            continue

        if HAS_SCIPY:
            stat, pvalue = stats.ks_2samp(ref, cur)
        else:
            stat, pvalue = 0.0, 1.0

        results.append({
            "feature": col,
            "ks_stat": round(float(stat), 4),
            "p_value": round(float(pvalue), 4),
            "drifted": bool(pvalue < 0.05),
        })

    ks_path = output_dir / "ks_drift_results.csv"
    pd.DataFrame(results).to_csv(ks_path, index=False)
    return results, ks_path


def fallback_drift_share(report):
    if not report["features"]:
        return 0.0
    drifted = sum(1 for item in report["features"] if item["status"] == "ALERTE")
    return drifted / len(report["features"])


def handle_retraining(drift_share):
    if drift_share > RETRAIN_THRESHOLD:
        print(f"CRITIQUE : drift {drift_share:.2%} > seuil {RETRAIN_THRESHOLD:.0%}")
        subprocess.run(["python", "train.py"], cwd=str(PROJECT_ROOT / "backend"), check=True)
        return 1

    if drift_share > WARN_THRESHOLD:
        print(f"AVERTISSEMENT : drift {drift_share:.2%} - surveillance renforcee")
        return 0

    print(f"OK : drift {drift_share:.2%} - modele stable")
    return 0


def log_report_to_mlflow(report, json_path, markdown_path, ks_results, ks_path, evidently_result, retrain_triggered):
    mlflow_uri = f"sqlite:///{PROJECT_ROOT / 'mlflow.db'}"
    mlflow.set_tracking_uri(mlflow_uri)
    mlflow.set_experiment("Car_Price_Data_Drift")

    with mlflow.start_run(run_name="data_drift_check"):
        mlflow.log_metric("max_psi", report["max_psi"])
        mlflow.log_metric("alert_count", report["alert_count"])
        mlflow.log_metric("warning_count", report["warning_count"])
        mlflow.log_metric("retrain_triggered", retrain_triggered)
        mlflow.log_param("global_status", report["global_status"])
        mlflow.log_artifact(str(json_path))
        mlflow.log_artifact(str(markdown_path))
        mlflow.log_artifact(str(ks_path))

        for item in ks_results:
            mlflow.log_metric(
                f"ks_pvalue_{safe_metric_name(item['feature'])}",
                item["p_value"],
            )

        if evidently_result:
            mlflow.log_metric("drift_share", evidently_result["drift_share"])
            mlflow.log_metric("drifted_columns", evidently_result["drifted_columns"])
            mlflow.log_metric("total_columns", evidently_result["total_columns"])
            mlflow.log_metric("dataset_drifted", int(evidently_result["dataset_drift"]))
            mlflow.log_artifact(str(evidently_result["html_path"]))


def main():
    parser = argparse.ArgumentParser(description="Detection du data drift")
    parser.add_argument("--reference", default=str(DEFAULT_DATASET))
    parser.add_argument("--current", default=None)
    parser.add_argument("--output-dir", default=str(DEFAULT_REPORT_DIR))
    parser.add_argument("--no-mlflow", action="store_true")
    parser.add_argument("--no-retrain", action="store_true")
    args = parser.parse_args()

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    reference_df, current_df = load_reference_and_current(args.reference, args.current)
    report = build_report(reference_df, current_df)

    json_path = output_dir / "data_drift_report.json"
    markdown_path = output_dir / "data_drift_report.md"

    json_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    write_markdown_report(report, markdown_path)

    evidently_result = run_evidently(reference_df, current_df, output_dir)
    ks_results, ks_path = run_ks_test(reference_df, current_df, output_dir)

    if not evidently_result:
        write_fallback_html_report(report, ks_results, output_dir / "drift_report.html")

    drift_share = (
        evidently_result["drift_share"]
        if evidently_result
        else fallback_drift_share(report)
    )

    retrain_triggered = 0
    if not args.no_retrain:
        retrain_triggered = handle_retraining(drift_share)

    if not args.no_mlflow:
        log_report_to_mlflow(
            report,
            json_path,
            markdown_path,
            ks_results,
            ks_path,
            evidently_result,
            retrain_triggered,
        )

    print(f"Rapport data drift genere: {json_path}")
    print(f"Statut global: {report['global_status']} | PSI max: {report['max_psi']}")
    print(f"Drift share: {drift_share:.2%}")

    if evidently_result:
        print(
            "Colonnes driftees: "
            f"{evidently_result['drifted_columns']}/{evidently_result['total_columns']}"
        )
    else:
        print("Evidently non installe: rapport HTML non genere.")

    if report["global_status"] == "ALERTE":
        print("Data drift important detecte selon le PSI.")


if __name__ == "__main__":
    main()
