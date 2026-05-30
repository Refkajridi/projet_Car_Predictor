import joblib
from data_loader import load_data
from sklearn.metrics import r2_score, mean_squared_error, mean_absolute_error
import numpy as np
import os

def evaluate():
    model_path = "best_model.pkl"
    if not os.path.exists(model_path):
        print(f"Trained model '{model_path}' not found. Please run train.py first.")
        return
        
    model = joblib.load(model_path)
    _, X_test, _, y_test = load_data('../car_price_prediction.csv')
    
    if X_test.empty:
        print("No evaluation data available. Exiting...")
        return
        
    preds = model.predict(X_test)
    r2 = r2_score(y_test, preds)
    rmse = np.sqrt(mean_squared_error(y_test, preds))
    mae = mean_absolute_error(y_test, preds)
    
    print("\n--- Model Evaluation ---")
    print(f"R2 Score: {r2:.3f}")
    print(f"RMSE:     {rmse:.3f}")
    print(f"MAE:      {mae:.3f}")
    print("------------------------\n")

if __name__ == "__main__":
    evaluate()
