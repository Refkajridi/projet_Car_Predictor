const API_URL = 'http://localhost:8000';
export const TACHE4_NOTEBOOK_URL = `${API_URL}/tache4/notebook`;
export const DRIFT_REPORT_URL = `${API_URL}/drift/report`;

export const getModels = async () => {
  try {
    const response = await fetch(`${API_URL}/models`);
    if (!response.ok) return { models: [] };
    return await response.json();
  } catch (error) {
    console.error("Erreur lors de la récupération des modèles:", error);
    return { models: [] };
  }
};

export const predictPrice = async (carFeatures, model_name = "Random Forest") => {
  try {
    const response = await fetch(`${API_URL}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        features: carFeatures,
        model_name: model_name
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Erreur lors de la prédiction');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Erreur d'API:", error);
    throw error;
  }
};

export const checkHealth = async () => {
    try {
      const response = await fetch(`${API_URL}/health`);
      if (!response.ok) return { status: 'error', models_loaded: 0 };
      return await response.json();
    } catch {
      return { status: 'error', models_loaded: 0 };
    }
};

export const trainModel = async (modelName) => {
  try {
    const response = await fetch(`${API_URL}/train`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model_name: modelName }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Erreur lors de l'entraînement");
    }

    return await response.json();
  } catch (error) {
    console.error("Erreur d'API (train):", error);
    throw error;
  }
};

export const getTache4Analysis = async () => {
  try {
    const response = await fetch(`${API_URL}/tache4/analysis`);
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Erreur lors de la récupération de l'analyse Tâche 4");
    }
    return await response.json();
  } catch (error) {
    console.error("Erreur d'API (tache4/analysis):", error);
    throw error;
  }
};

export const getDriftSummary = async () => {
  try {
    const response = await fetch(`${API_URL}/drift/summary`);
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Erreur lors de la récupération du rapport Data Drift");
    }
    return await response.json();
  } catch (error) {
    console.error("Erreur d'API (drift/summary):", error);
    throw error;
  }
};

export const getMakefileCommands = async () => {
  try {
    const response = await fetch(`${API_URL}/makefile/commands`);
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Erreur lors de la récupération des commandes Makefile");
    }
    return await response.json();
  } catch (error) {
    console.error("Erreur d'API (makefile/commands):", error);
    throw error;
  }
};

export const executeMakefileCommand = async (command) => {
  try {
    const response = await fetch(`${API_URL}/makefile/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ command }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Erreur lors de l'exécution de la commande");
    }

    return await response.json();
  } catch (error) {
    console.error("Erreur d'API (makefile/execute):", error);
    throw error;
  }
};
