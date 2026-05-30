from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = PROJECT_ROOT / "car_price_prediction.csv"
REPORTS_DIR = PROJECT_ROOT / "reports"
TARGET_COLUMN = "Price"


def main():
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(DATA_PATH)
    X = df.drop(TARGET_COLUMN, axis=1)
    y = df[TARGET_COLUMN]

    X_train, X_test, _, _ = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
    )

    X_prod = X_test.copy()
    num_cols = X_prod.select_dtypes(include=np.number).columns

    np.random.seed(42)
    for col in num_cols[:2]:
        X_prod[col] = X_prod[col] * 1.6 + np.random.normal(0, 0.5, len(X_prod))

    reference_path = REPORTS_DIR / "reference_data.csv"
    production_path = REPORTS_DIR / "production_drifted.csv"

    X_train.to_csv(reference_path, index=False)
    X_prod.to_csv(production_path, index=False)

    first_col = X_train.select_dtypes(include=np.number).columns[0]
    print(
        f"Moyenne {first_col} - Ref: {X_train[first_col].mean():.3f} "
        f"| Prod: {X_prod[first_col].mean():.3f}"
    )
    print(f"Reference sauvegardee: {reference_path}")
    print(f"Production driftee sauvegardee: {production_path}")


if __name__ == "__main__":
    main()
