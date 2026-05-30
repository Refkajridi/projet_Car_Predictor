// constants.js

export const MANUFACTURERS = [
  "ACURA", "ALFA ROMEO", "ASTON MARTIN", "AUDI", "BENTLEY", "BMW", "BUICK", "CADILLAC", 
  "CHEVROLET", "CHRYSLER", "CITROEN", "DAEWOO", "DAIHATSU", "DODGE", "FERRARI", "FIAT", 
  "FORD", "GAZ", "GMC", "GREATWALL", "HAVAL", "HONDA", "HUMMER", "HYUNDAI", "INFINITI", 
  "ISUZU", "JAGUAR", "JEEP", "KIA", "LAMBORGHINI", "LANCIA", "LAND ROVER", "LEXUS", 
  "LINCOLN", "MASERATI", "MAZDA", "MERCEDES-BENZ", "MERCURY", "MINI", "MITSUBISHI", 
  "MOSKVICH", "NISSAN", "OPEL", "PEUGEOT", "PONTIAC", "PORSCHE", "RENAULT", "ROLLS-ROYCE", 
  "ROVER", "SAAB", "SATURN", "SCION", "SEAT", "SKODA", "SSANGYONG", "SUBARU", "SUZUKI", 
  "TESLA", "TOYOTA", "UAZ", "VAZ", "VOLKSWAGEN", "VOLVO", "ZAZ"
];

export const CATEGORIES = [
  "Sedan", "Jeep", "Hatchback", "Universal", "Coupe", "Minivan", "Cabriolet", 
  "Limousine", "Microbus", "Pickup", "Goods wagon"
];

export const COLORS = [
  "Black", "White", "Silver", "Grey", "Blue", "Red", "Green", "Brown", "Beige", 
  "Golden", "Orange", "Yellow", "Pink", "Purple", "Sky blue", "Carnelian red"
];

export const FUELS = ["Petrol", "Diesel", "Hybrid", "Plug-in Hybrid", "CNG", "LPG", "Hydrogen"];
export const GEARS = ["Automatic", "Manual", "Tiptronic", "Variator"];
export const CYLINDERS = [1,2,3,4,5,6,7,8,9,10,12,14,16];
export const DRIVES = ["Front", "4x4", "Rear"];
export const DOORS = ["2", "4", "5"];

export const BRAND_PREMIUM = {
  "ROLLS-ROYCE": 50000,
  "BENTLEY": 40000,
  "LAMBORGHINI": 45000,
  "FERRARI": 50000,
  "MASERATI": 20000,
  "ASTON MARTIN": 25000,
  "PORSCHE": 15000,
  "LEXUS": 5000,
  "BMW": 8000,
  "MERCEDES-BENZ": 10000,
  "AUDI": 7000,
  "VOLKSWAGEN": 2000,
  "TOYOTA": 1000,
  "HONDA": 500
};

export function isPremium(brand) {
  return BRAND_PREMIUM[brand] !== undefined && BRAND_PREMIUM[brand] > 0;
}

export function calculatePrice(features) {
  const { year, mileage, engineVol, cylinders, airbags, fuel, gear, leather, drive, manufacturer } = features;
  
  let basePrice = (2024 - year) * (-500)
    + mileage * (-0.03)
    + engineVol * 2000
    + cylinders * 300
    + airbags * 200
    + (fuel === 'Hybrid' ? 3000 : 0)
    + (fuel === 'Plug-in Hybrid' ? 5000 : 0)
    + (gear === 'Automatic' ? 1500 : 0)
    + (leather === 'Yes' ? 1000 : 0)
    + (drive === '4x4' ? 2000 : 0)
    + (BRAND_PREMIUM[manufacturer] || 0)
    + 8000;

  // Clamp entre $500 et $150 000
  return Math.min(Math.max(basePrice, 500), 150000);
}

// Données simulées pour l'EDA et la Performance
export const SIMULATED_DATA = {
  globalMedian: 12500,
  stats: {
    rawRows: 19237,
    cleanRows: 17102,
    medianPrice: 12500,
    brands: 64,
    r2: 0.847,
    mae: 1842,
    rmse: 3210
  },
  featureImportances: [
    { name: "age", val: 28.4 },
    { name: "log_mileage", val: 22.1 },
    { name: "Manufacturer_enc", val: 15.3 },
    { name: "Engine volume", val: 8.7 },
    { name: "km_per_year", val: 6.2 },
    { name: "Cylinders", val: 4.1 },
    { name: "log_levy", val: 3.8 },
    { name: "Airbags", val: 3.2 },
    { name: "Gear box type_enc", val: 2.9 },
    { name: "Fuel type_enc", val: 2.1 },
    { name: "Drive wheels_enc", val: 1.4 },
    { name: "leather_bin", val: 0.8 },
    { name: "Color_enc", val: 0.5 },
    { name: "Category_enc", val: 0.3 },
    { name: "left_wheel", val: 0.1 },
    { name: "Doors", val: 0.1 }
  ],
  priceDistBins: [
    { bin: 0, count: 500 }, { bin: 5000, count: 3000 }, { bin: 10000, count: 7000 },
    { bin: 15000, count: 5500 }, { bin: 20000, count: 4200 }, { bin: 25000, count: 3100 },
    { bin: 30000, count: 2400 }, { bin: 40000, count: 1800 }, { bin: 50000, count: 1200 },
    { bin: 60000, count: 800 }, { bin: 70000, count: 400 }, { bin: 80000, count: 200 },
    { bin: 100000, count: 80 }, { bin: 120000, count: 30 }, { bin: 150000, count: 10 }
  ],
  brandMedians: [
    { name: "FERRARI", price: 70000, type: "Premium" },
    { name: "ROLLS-ROYCE", price: 68000, type: "Premium" },
    { name: "LAMBORGHINI", price: 62000, type: "Premium" },
    { name: "BENTLEY", price: 58000, type: "Premium" },
    { name: "PORSCHE", price: 42000, type: "Premium" },
    { name: "MERCEDES-BENZ", price: 28000, type: "Premium" },
    { name: "BMW", price: 22000, type: "Premium" },
    { name: "AUDI", price: 19000, type: "Premium" },
    { name: "LEXUS", price: 18000, type: "Premium" },
    { name: "TOYOTA", price: 11000, type: "Standard" }
  ],
  fuelMedians: [
    { name: "Hydrogen", price: 35000 },
    { name: "Plug-in H.", price: 28000 },
    { name: "Hybrid", price: 22000 },
    { name: "Diesel", price: 14000 },
    { name: "Petrol", price: 11000 },
    { name: "CNG", price: 9000 },
    { name: "LPG", price: 8000 }
  ],
  gearMedians: [
    { name: "Tiptronic", price: 18000 },
    { name: "Automatic", price: 16000 },
    { name: "Variator", price: 12000 },
    { name: "Manual", price: 9000 }
  ],
  yearlyEvol: Array.from({length: 25}, (_, i) => ({
    year: 2000 + i,
    price: Math.round(3000 + Math.pow((i) / 24, 2) * 22000)
  }))
};
