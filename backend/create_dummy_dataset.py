import pandas as pd
import numpy as np
import os

def generate_dummy_data(output_path="../car_price_prediction.csv", num_samples=1000):
    np.random.seed(42)
    
    manufacturers = ['TOYOTA', 'BMW', 'MERCEDES-BENZ', 'HONDA', 'FORD', 'HYUNDAI', 'AUDI']
    categories = ['Sedan', 'Jeep', 'Hatchback', 'Minivan', 'Coupe']
    colors = ['Silver', 'Black', 'White', 'Grey', 'Blue', 'Red']
    fuels = ['Petrol', 'Diesel', 'Hybrid', 'LPG']
    gears = ['Automatic', 'Tiptronic', 'Manual', 'Variator']
    drives = ['Front', 'Rear', '4x4']
    doors_opts = ['4', '2', '>5']
    leathers = ['Yes', 'No']
    wheels = ['Left wheel', 'Right-hand drive']
    
    data = {
        'manufacturer': np.random.choice(manufacturers, num_samples),
        'year': np.random.randint(2000, 2024, num_samples),
        'category': np.random.choice(categories, num_samples),
        'color': np.random.choice(colors, num_samples),
        'fuel': np.random.choice(fuels, num_samples),
        'engineVol': np.round(np.random.uniform(1.0, 5.0, num_samples), 1),
        'gear': np.random.choice(gears, num_samples),
        'cylinders': np.random.randint(4, 8, num_samples),
        'mileage': np.random.randint(10000, 300000, num_samples),
        'drive': np.random.choice(drives, num_samples),
        'doors': np.random.choice(doors_opts, num_samples),
        'airbags': np.random.randint(2, 12, num_samples),
        'leather': np.random.choice(leathers, num_samples),
        'wheel': np.random.choice(wheels, num_samples),
        'levy': np.random.randint(0, 2000, num_samples)
    }
    
    df = pd.DataFrame(data)
    
    # Very naive price calculation logic based on year and brand just for reasonable ML targets
    base_price = 15000
    df['Price'] = base_price + (df['year'] - 2000) * 1000 - (df['mileage'] * 0.05)
    
    # Add brand premium
    premium_brands = ['BMW', 'MERCEDES-BENZ', 'AUDI']
    df['Price'] = df.apply(lambda x: x['Price'] * 1.5 if x['manufacturer'] in premium_brands else x['Price'], axis=1)
    
    # Make sure prices are positive
    df['Price'] = df['Price'].apply(lambda x: max(1000, int(x)))
    
    df.to_csv(output_path, index=False)
    print(f"Generated {num_samples} rows of fake car training data at '{output_path}'")

if __name__ == "__main__":
    generate_dummy_data()
