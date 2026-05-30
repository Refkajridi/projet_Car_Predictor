import pandas as pd
import os
from sklearn.model_selection import train_test_split
from create_dummy_dataset import generate_dummy_data

def load_data(filepath='../car_price_prediction.csv'):
    if not os.path.exists(filepath):
        print(f"Warning: {filepath} not found. Génération d'un dataset factice pour que le projet fonctionne !...")
        generate_dummy_data(output_path=filepath, num_samples=2000)
    
    
    df = pd.read_csv(filepath)
    # The target column is 'Price'
    target_col = 'Price' if 'Price' in df.columns else df.columns[-1]
    
    X = df.drop(columns=[target_col])
    y = df[target_col]
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    return X_train, X_test, y_train, y_test
