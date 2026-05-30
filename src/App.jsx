import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  LineChart, Line, AreaChart, Area, Cell, ScatterChart, Scatter, ZAxis, ReferenceLine
} from 'recharts';
import { 
  Car, Activity, BarChart2, BookOpen, Clock, MapPin, Zap, Settings, Star, AlertCircle, Info,
  Check, Play, Save, Database, Trash2, Search, Sliders, Code, RefreshCw, TrendingUp, AlertTriangle, Terminal
} from 'lucide-react';
import {
  MANUFACTURERS, CATEGORIES, COLORS, FUELS, GEARS, CYLINDERS, DRIVES, DOORS,
  BRAND_PREMIUM, isPremium, calculatePrice, SIMULATED_DATA
} from './constants';
import { predictPrice, getModels, trainModel, getTache4Analysis, TACHE4_NOTEBOOK_URL, getDriftSummary, DRIFT_REPORT_URL } from './services/api';
import MakefilePanel from './MakefilePanel';

// --- COMPONENTS ---

// 1. Sidebar Component
const Sidebar = ({ activePage, setActivePage }) => {
  const links = [
    { id: 'predict', label: 'Prédiction', icon: <Car size={20} /> },
    { id: 'eda', label: 'Analyse EDA', icon: <BarChart2 size={20} /> },
    { id: 'perf', label: 'Performance', icon: <Activity size={20} /> },
    { id: 'training', label: 'MLFlow Training', icon: <Zap size={20} /> },
    { id: 'tache4', label: 'Tâche 4 (Bilan)', icon: <Search size={20} /> },
    { id: 'drift', label: 'Data Drift', icon: <AlertTriangle size={20} /> },
    { id: 'makefile', label: 'Makefile Manager', icon: <Terminal size={20} /> },
    { id: 'guide', label: 'Guide', icon: <BookOpen size={20} /> }
  ];

  return (
    <div className="w-60 bg-cp-dark text-white min-h-screen fixed left-0 top-0 flex flex-col pt-8 border-r border-[#1e1e24]">
      <div className="px-6 mb-10">
        <h1 className="text-2xl font-syne font-extrabold tracking-tight">
          Car<span className="text-cp-violet-light">Pricer</span>
        </h1>
        <p className="text-cp-muted text-sm mt-1">ML Price Estimator</p>
      </div>
      
      <nav className="flex-1 px-4 space-y-2">
        {links.map((link) => (
          <button
            key={link.id}
            onClick={() => setActivePage(link.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activePage === link.id 
                ? 'bg-cp-violet text-white shadow-lg' 
                : 'text-cp-muted hover:bg-cp-dark-hover hover:text-white'
            }`}
          >
            {link.icon}
            <span className="font-medium font-sans">{link.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-6 border-t border-[#1e1e24] text-xs text-cp-muted font-sans flex items-center justify-center gap-2">
        <Zap size={14} className="text-cp-violet-light" />
        MLOps · Étape 1 · Random Forest
      </div>
    </div>
  );
};

// 2. Page Header
const PageHeader = ({ title, subtitle, badge }) => (
  <div className="bg-cp-dark text-white rounded-2xl p-8 mb-8 flex items-center justify-between shadow-sm">
    <div>
      <h2 className="text-3xl font-syne mb-2">{title}</h2>
      <p className="text-cp-muted font-sans">{subtitle}</p>
    </div>
    {badge && (
      <div className="bg-[#1e1e24] text-cp-violet-light px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2">
        <Settings size={16} />
        {badge}
      </div>
    )}
  </div>
);

// 3. Page: Predictor
const PredictorPage = () => {
  const [formData, setFormData] = useState({
    manufacturer: 'TOYOTA',
    year: 2015,
    category: 'Sedan',
    color: 'Silver',
    fuel: 'Petrol',
    engineVol: 2.0,
    gear: 'Automatic',
    cylinders: 4,
    mileage: 100000,
    drive: 'Front',
    doors: '4',
    airbags: 4,
    leather: 'No',
    wheel: 'Left wheel',
    levy: 0
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Handle number conversions
    const numFields = ['year', 'engineVol', 'cylinders', 'mileage', 'airbags', 'levy'];
    const parsedValue = numFields.includes(name) ? Number(value) : value;
    setFormData(prev => ({ ...prev, [name]: parsedValue }));
  };

  const [availableModels, setAvailableModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('Random Forest');

  const [estimatedPrice, setEstimatedPrice] = useState(18500);
  const [isLoading, setIsLoading] = useState(false);
  const [backendError, setBackendError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    
    // Default fetch models
    const fetchAvailModels = async () => {
      try {
        const res = await getModels();
        if (isMounted && res.models && res.models.length > 0) {
          setAvailableModels(res.models);
          if (!res.models.includes('Random Forest')) {
            setSelectedModel(res.models[0]);
          }
        }
      } catch(e) {}
    };
    fetchAvailModels();

    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchPrediction = async () => {
      setIsLoading(true);
      setBackendError(null);
      try {
        const result = await predictPrice(formData, selectedModel);
        if (isMounted && result.price) {
          setEstimatedPrice(result.price);
        }
      } catch (err) {
        if (isMounted) {
          setBackendError(err.message);
          // Fallback to heuristic to keep UI responsive if API is down
          setEstimatedPrice(calculatePrice(formData));
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    
    // Slight debounce for slider updates
    const timeoutId = setTimeout(() => {
      fetchPrediction();
    }, 400);
    
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [formData, selectedModel]);

  const formattedPrice = isLoading 
    ? "Calcul..." 
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(estimatedPrice);
  
  // Simulated ranges
  const rangeMin = estimatedPrice * 0.85;
  const rangeMax = estimatedPrice * 1.15;

  const medianBrand = estimatedPrice * (0.9 + Math.random() * 0.2); // Simplified static median simulation on the fly
  
  // Comparisons vs Market
  const percBrand = ((estimatedPrice - medianBrand) / medianBrand) * 100;
  const percMarket = ((estimatedPrice - SIMULATED_DATA.globalMedian) / SIMULATED_DATA.globalMedian) * 100;

  return (
    <div className="animate-in fade-in duration-300">
      <PageHeader 
        title="Prédiction de prix" 
        subtitle="Renseignez les caractéristiques du véhicule" 
        badge={`${selectedModel} · MLflow`}
      />

      <div className="flex flex-col lg:flex-row gap-8">
        {/* LEFT COLUMN: FORM */}
        <div className="lg:w-[60%] space-y-6">
          
          <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2"><Zap size={18} className="text-cp-violet"/> Modèle MLflow</h3>
            <div className="flex flex-col sm:flex-row items-center gap-4">
               <div className="w-full sm:flex-1">
                 <select 
                   value={selectedModel} 
                   onChange={(e) => setSelectedModel(e.target.value)} 
                   className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:border-cp-violet focus:ring-1 focus:ring-cp-violet bg-white font-medium shadow-sm transition-all"
                 >
                   {availableModels.length > 0 ? (
                     availableModels.map(m => <option key={m} value={m}>{m}</option>)
                   ) : (
                     <option value="Random Forest">Random Forest (Défaut)</option>
                   )}
                 </select>
               </div>
               <div className="text-xs text-cp-muted w-full sm:w-1/2">
                 Sélectionnez l'algorithme entraîné et versionné dans votre Backend pour évaluer le prix.
               </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2"><MapPin size={18} className="text-cp-violet"/> Identification</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Marque</label>
                <select name="manufacturer" value={formData.manufacturer} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:border-cp-violet focus:ring-1 focus:ring-cp-violet bg-white">
                  {MANUFACTURERS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Catégorie</label>
                <select name="category" value={formData.category} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:border-cp-violet bg-white">
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-600 mb-1 flex justify-between">
                  <span>Année</span> <span className="font-bold text-cp-violet">{formData.year}</span>
                </label>
                <input type="range" name="year" min="1990" max="2024" value={formData.year} onChange={handleChange} className="w-full accent-cp-violet" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-600 mb-1">Couleur</label>
                <select name="color" value={formData.color} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2"><Settings size={18} className="text-cp-violet"/> Motorisation</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Carburant</label>
                <select name="fuel" value={formData.fuel} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  {FUELS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Boîte</label>
                <select name="gear" value={formData.gear} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  {GEARS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Cylindrée (L)</label>
                <input type="number" name="engineVol" min="0.5" max="8.0" step="0.1" value={formData.engineVol} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white focus:outline-none focus:border-cp-violet"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Cylindres</label>
                <select name="cylinders" value={formData.cylinders} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  {CYLINDERS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2"><Settings size={18} className="text-cp-violet"/> Équipements</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-600 mb-1 flex justify-between">
                  <span>Kilométrage</span> <span className="font-bold text-cp-violet">{formData.mileage.toLocaleString()} km</span>
                </label>
                <input type="range" name="mileage" min="0" max="500000" step="5000" value={formData.mileage} onChange={handleChange} className="w-full accent-cp-violet" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Traction</label>
                <select name="drive" value={formData.drive} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  {DRIVES.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Portes</label>
                <select name="doors" value={formData.doors} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  {DOORS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-600 mb-1 flex justify-between">
                  <span>Airbags</span> <span className="font-bold text-cp-violet">{formData.airbags}</span>
                </label>
                <input type="range" name="airbags" min="0" max="16" value={formData.airbags} onChange={handleChange} className="w-full accent-cp-violet" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Cuir</label>
                <select name="leather" value={formData.leather} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Volant</label>
                <select name="wheel" value={formData.wheel} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2.5 bg-white">
                  <option value="Left wheel">Left wheel</option>
                  <option value="Right-hand drive">Right-hand drive</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: RESULTS */}
        <div className="lg:w-[40%] space-y-6">
          <div className="bg-cp-dark text-white p-8 rounded-2xl shadow-lg relative overflow-hidden">
            {/* Visual background gradient pulse */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-cp-violet rounded-full opacity-20 blur-3xl animate-pulse"></div>
            
            <p className="text-cp-muted text-xs font-bold tracking-widest uppercase mb-2 relative z-10">Prix Estimé</p>
            <h2 className="text-5xl font-syne font-extrabold text-cp-violet-light mb-2 relative z-10">{formattedPrice}</h2>
            <p className="text-gray-400 text-sm relative z-10">Fourchette ${Math.round(rangeMin).toLocaleString()} — ${Math.round(rangeMax).toLocaleString()}</p>
            
            <div className="flex flex-wrap gap-2 mt-6 relative z-10">
              <span className="bg-[#1e1e24] px-3 py-1.5 rounded-lg text-sm text-gray-300 border border-gray-700">📅 {2024 - formData.year} ans</span>
              <span className="bg-[#1e1e24] px-3 py-1.5 rounded-lg text-sm text-gray-300 border border-gray-700">📍 {formData.mileage >= 1000 ? (formData.mileage/1000).toFixed(0)+'k' : formData.mileage} km</span>
              <span className="bg-[#1e1e24] px-3 py-1.5 rounded-lg text-sm text-gray-300 border border-gray-700">⚡ {formData.fuel}</span>
              <span className="bg-[#1e1e24] px-3 py-1.5 rounded-lg text-sm text-gray-300 border border-gray-700">⚙️ {formData.gear}</span>
              {isPremium(formData.manufacturer) && (
                <span className="bg-indigo-900/40 text-cp-violet-light border border-cp-violet/30 px-3 py-1.5 rounded-lg text-sm">⭐ Premium</span>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-lg font-bold mb-5">Comparaison marché</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-24 text-sm text-gray-600 text-right">Estimation</span>
                <div className="flex-1 bg-[#f0f0f0] rounded-full h-1.5 overflow-hidden">
                  <div className="bg-cp-violet-light h-full rounded-full" style={{ width: `${Math.min((estimatedPrice/80000)*100, 100)}%` }}></div>
                </div>
                <span className="w-20 text-sm font-bold">${Math.round(estimatedPrice).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-24 text-sm text-gray-600 text-right font-medium text-ellipsis overflow-hidden whitespace-nowrap" title={formData.manufacturer}>{formData.manufacturer}</span>
                <div className="flex-1 bg-[#f0f0f0] rounded-full h-1.5 overflow-hidden">
                  <div className="bg-cp-violet h-full rounded-full" style={{ width: `${Math.min((medianBrand/80000)*100, 100)}%` }}></div>
                </div>
                <span className="w-20 text-sm font-bold">${Math.round(medianBrand).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-24 text-sm text-gray-600 text-right">Global</span>
                <div className="flex-1 bg-[#f0f0f0] rounded-full h-1.5 overflow-hidden">
                  <div className="bg-gray-400 h-full rounded-full" style={{ width: `${Math.min((SIMULATED_DATA.globalMedian/80000)*100, 100)}%` }}></div>
                </div>
                <span className="w-20 text-sm font-bold">${SIMULATED_DATA.globalMedian.toLocaleString()}</span>
              </div>
            </div>
            
            <p className="mt-5 text-sm text-center">
              vs {formData.manufacturer}: <span className={percBrand > 0 ? "text-[#d94f4f] font-bold" : "text-[#1a9e6b] font-bold"}>{percBrand > 0 ? '+' : ''}{percBrand.toFixed(1)}%</span> · 
              vs marché: <span className={percMarket > 0 ? "text-[#d94f4f] font-bold" : "text-[#1a9e6b] font-bold"}>{percMarket > 0 ? '+' : ''}{percMarket.toFixed(1)}%</span>
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-lg font-bold mb-4">Facteurs de ce prix</h3>
            <div className="space-y-3">
              {(2024 - formData.year) > 10 && (
                <div className="flex items-center gap-3">
                  <Clock size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Véhicule ancien</span>
                  <span className="text-sm text-gray-500">{2024 - formData.year} ans</span>
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                </div>
              )}
              {(2024 - formData.year) <= 3 && (
                <div className="flex items-center gap-3">
                  <Star size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Véhicule récent</span>
                  <span className="text-sm text-gray-500">{2024 - formData.year} ans</span>
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                </div>
              )}
              {formData.mileage / Math.max((2024 - formData.year), 1) > 20000 && (
                <div className="flex items-center gap-3">
                  <TrendingUp size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Usure élevée</span>
                  <span className="text-sm text-gray-500">{Math.round(formData.mileage / Math.max((2024 - formData.year), 1)).toLocaleString()} km/an</span>
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                </div>
              )}
              {formData.mileage / Math.max((2024 - formData.year), 1) < 8000 && (
                <div className="flex items-center gap-3">
                  <MapPin size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Faible usure</span>
                  <span className="text-sm text-gray-500">{Math.round(formData.mileage / Math.max((2024 - formData.year), 1)).toLocaleString()} km/an</span>
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                </div>
              )}
              {['Hybrid', 'Plug-in Hybrid', 'Hydrogen'].includes(formData.fuel) && (
                <div className="flex items-center gap-3">
                  <Zap size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Carburant éco</span>
                  <span className="text-sm text-gray-500">{formData.fuel}</span>
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                </div>
              )}
              {isPremium(formData.manufacturer) && (
                <div className="flex items-center gap-3">
                  <Star size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Marque premium</span>
                  <span className="text-sm text-gray-500">{formData.manufacturer}</span>
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                </div>
              )}
              {formData.gear === 'Automatic' && (
                <div className="flex items-center gap-3">
                  <Settings size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Boîte automatique</span>
                  <span className="text-sm text-gray-500">Confort</span>
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                </div>
              )}
              {formData.leather === 'Yes' && (
                <div className="flex items-center gap-3">
                  <Settings size={16} className="text-gray-500" />
                  <span className="flex-1 text-sm font-medium">Cuir intérieur</span>
                  <span className="text-sm text-gray-500">Luxe</span>
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-sm text-gray-500 mb-2 font-bold uppercase tracking-wide">Position marché</h3>
            <div className="relative h-6 bg-gray-100 rounded-lg mt-4 mb-2">
              <div className="absolute top-0 left-0 h-full bg-cp-violet-pastel rounded-l-lg transition-all" style={{ width: `${Math.min((estimatedPrice/200000)*100, 100)}%` }}></div>
              <div className="absolute top-[-4px] bottom-[-4px] w-1 bg-cp-violet z-10 transition-all" style={{ left: `${Math.min((estimatedPrice/200000)*100, 100)}%` }}></div>
            </div>
            <div className="flex justify-between text-[10px] sm:text-xs text-gray-500 font-bold px-1">
              <span>$0</span>
              <span>$50k</span>
              <span>$100k</span>
              <span>$150k</span>
              <span>$200k</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 4. Page: EDA
const EdaPage = () => {
  const [activeTab, setActiveTab] = useState(0);
  const metrics = SIMULATED_DATA.stats;

  return (
    <div className="animate-in fade-in duration-300">
      <PageHeader 
        title="Analyse Exploratoire" 
        subtitle="Distribution et analyse des données d'entraînement" 
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {[
          { l: "LIGNES BRUTES", v: metrics.rawRows.toLocaleString() },
          { l: "APRÈS NETTOYAGE", v: metrics.cleanRows.toLocaleString(), c: "text-cp-violet" },
          { l: "PRIX MÉDIAN", v: `$${metrics.medianPrice.toLocaleString()}` },
          { l: "MARQUES", v: metrics.brands },
          { l: "R² MODÈLE", v: metrics.r2 }
        ].map((k, i) => (
          <div key={i} className="bg-[#f8f8f8] p-5 rounded-2xl border border-cp-border shadow-sm text-center">
            <div className="text-xs font-bold text-gray-400 mb-1">{k.l}</div>
            <div className={`text-2xl font-syne font-extrabold ${k.c || 'text-slate-800'}`}>{k.v}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-cp-border rounded-xl mb-6 overflow-hidden">
        <div className="flex border-b border-cp-border">
          {["📈 Distribution prix", "🏷️ Par marque", "⛽ Carburant & Boîte", "📅 Évolution annuelle"].map((t, i) => (
            <button 
              key={i} 
              onClick={() => setActiveTab(i)}
              className={`flex-1 py-4 text-sm font-semibold border-b-2 transition-colors ${activeTab === i ? 'border-cp-violet text-cp-violet bg-gray-50/50' : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'}`}
            >
              {t}
            </button>
          ))}
        </div>
        
        <div className="p-6">
          {activeTab === 0 && (
            <div>
              <div className="h-80 w-full mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SIMULATED_DATA.priceDistBins}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="bin" tickFormatter={t => `$${t/1000}k`} />
                    <YAxis />
                    <Tooltip formatter={(v) => [v, 'Véhicules']} labelFormatter={l => `Prix: ~$${l.toLocaleString()}`} />
                    <Bar dataKey="count" fill="#c4b5fd" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-4 gap-4 bg-gray-50 p-4 rounded-xl">
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase font-bold">Moyenne</p>
                  <p className="text-lg font-bold text-slate-800">$18,500</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase font-bold">Médiane</p>
                  <p className="text-lg font-bold text-slate-800">${metrics.medianPrice.toLocaleString()}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase font-bold">Min</p>
                  <p className="text-lg font-bold text-slate-800">$500</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 uppercase font-bold">Skewness</p>
                  <p className="text-lg font-bold text-slate-800">4.12 (Long tail)</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 1 && (
            <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SIMULATED_DATA.brandMedians} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eee" />
                  <XAxis type="number" tickFormatter={t => `$${t/1000}k`} />
                  <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12, fontWeight: 600}} />
                  <Tooltip formatter={v => `$${v.toLocaleString()}`} cursor={{fill: 'transparent'}} />
                  <Legend />
                  <Bar dataKey="price" name="Premium" data={SIMULATED_DATA.brandMedians.filter(d=>d.type==="Premium")} fill="#6d52d8" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="price" name="Standard" fill="#a78bfa" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {activeTab === 2 && (
            <div className="grid grid-cols-2 gap-8">
              <div className="h-64">
                <h4 className="text-center text-sm font-bold text-gray-600 mb-2">Par Carburant</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SIMULATED_DATA.fuelMedians}>
                    <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} />
                    <Tooltip />
                    <Bar dataKey="price" fill="#6d52d8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="h-64">
                <h4 className="text-center text-sm font-bold text-gray-600 mb-2">Par Boîte</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SIMULATED_DATA.gearMedians}>
                    <XAxis dataKey="name" tick={{fontSize: 10}} />
                    <Tooltip />
                    <Bar dataKey="price" fill="#0f0f11" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 3 && (
            <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SIMULATED_DATA.yearlyEvol}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" />
                  <YAxis tickFormatter={t => `$${t/1000}k`} />
                  <Tooltip formatter={v => `$${v.toLocaleString()}`} />
                  <Area type="monotone" dataKey="price" stroke="#6d52d8" fill="#c4b5fd" fillOpacity={0.6} strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// 5. Page: Performance
const PerformancePage = () => {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div className="animate-in fade-in duration-300">
      <PageHeader 
        title="Performance du Modèle" 
        subtitle="Évaluation des prédictions et importance des variables" 
      />

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-cp-border">
          <p className="text-xs text-gray-500 uppercase font-bold">MAE</p>
          <p className="text-2xl font-syne font-bold">${SIMULATED_DATA.stats.mae.toLocaleString()}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-cp-border">
          <p className="text-xs text-gray-500 uppercase font-bold">RMSE</p>
          <p className="text-2xl font-syne font-bold">${SIMULATED_DATA.stats.rmse.toLocaleString()}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-cp-border">
          <p className="text-xs text-gray-500 uppercase font-bold">R² Score</p>
          <p className="text-2xl font-syne font-bold text-cp-violet">{SIMULATED_DATA.stats.r2}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-cp-border">
          <p className="text-xs text-gray-500 uppercase font-bold">Train Set</p>
          <p className="text-2xl font-syne font-bold">{SIMULATED_DATA.stats.cleanRows.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-[#f0eeff] border border-[#d4c9fc] rounded-xl p-5 mb-8 flex items-start gap-4">
        <AlertCircle className="text-[#4a3b99] mt-0.5" />
        <div>
          <h4 className="font-bold text-[#4a3b99]">🎯 Qualité : Bon</h4>
          <p className="text-[#4a3b99] text-sm mt-1">Le modèle explique 84.7% de la variance des prix. L'erreur moyenne est d'environ $1,842, ce qui est très performant pour ce dataset sans recourir à des modèles de deep learning avancés.</p>
        </div>
      </div>

      <div className="bg-white border border-cp-border rounded-xl">
        <div className="flex border-b border-cp-border overflow-x-auto">
          <button onClick={() => setActiveTab(0)} className={`whitespace-nowrap px-6 py-4 font-semibold border-b-2 ${activeTab === 0 ? 'border-cp-violet text-cp-violet bg-gray-50/50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}>Importance des features</button>
          <button onClick={() => setActiveTab(1)} className={`whitespace-nowrap px-6 py-4 font-semibold border-b-2 ${activeTab === 1 ? 'border-cp-violet text-cp-violet bg-gray-50/50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}>Pipeline & Détails</button>
          <button onClick={() => setActiveTab(2)} className={`whitespace-nowrap px-6 py-4 font-semibold border-b-2 ${activeTab === 2 ? 'border-cp-violet text-cp-violet bg-gray-50/50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}><Zap size={16} className="inline mr-2" />Comparaison Algorithmes</button>
        </div>
        <div className="p-6">
          {activeTab === 0 && (
            <div className="flex flex-col md:flex-row gap-8">
              <div className="flex-1 h-[450px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SIMULATED_DATA.featureImportances} layout="vertical" margin={{ left: 30, right: 30 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={120} tick={{fontSize: 11}} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{fill: '#f8f8f8'}} formatter={v => `${v}%`} />
                    <Bar dataKey="val" radius={[0, 4, 4, 0]}>
                      {SIMULATED_DATA.featureImportances.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index < 3 ? '#6d52d8' : index < 6 ? '#c4b5fd' : '#e8e8f0'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full md:w-80">
                <h4 className="font-syne font-bold mb-4">Top 5 Drivers</h4>
                <div className="space-y-4">
                  {SIMULATED_DATA.featureImportances.slice(0,5).map((feat, i) => (
                    <div key={i} className="flex flex-col gap-1">
                      <div className="flex justify-between items-center text-sm">
                        <span className="bg-[#f0eeff] text-[#4a3b99] px-2 py-0.5 rounded text-xs font-mono">{i+1}. {feat.name}</span>
                        <span className="font-bold">{feat.val}%</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div className="bg-cp-violet h-1.5 rounded-full" style={{width: `${feat.val}%`}}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 1 && (
            <div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 uppercase font-bold">
                    <th className="p-3 rounded-tl-lg">Étape</th>
                    <th className="p-3">Colonnes cibles</th>
                    <th className="p-3 rounded-tr-lg">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr><td className="p-3 font-semibold text-cp-violet">Nettoyage</td><td className="p-3 font-mono text-xs">Price, Mileage</td><td className="p-3">Log-transformation (log1p) & IQR filtering</td></tr>
                  <tr><td className="p-3 font-semibold text-cp-violet">Categorical</td><td className="p-3 font-mono text-xs">Manufacturer, Model, Fuel</td><td className="p-3">Target Encoding & Frequency Encoding</td></tr>
                  <tr><td className="p-3 font-semibold text-cp-violet">Feature Eng.</td><td className="p-3 font-mono text-xs">Age, km_per_year</td><td className="p-3">Année courante - Prod. year, Mileage/Age</td></tr>
                  <tr><td className="p-3 font-semibold text-cp-violet">Scaling</td><td className="p-3 font-mono text-xs">Continuous vars</td><td className="p-3">StandardScaler()</td></tr>
                  <tr><td className="p-3 font-semibold text-cp-violet">Modélisation</td><td className="p-3 font-mono text-xs">Toutes</td><td className="p-3">RandomForestRegressor (n_estimators=200)</td></tr>
                </tbody>
              </table>

              <div className="mt-8 bg-gray-50 border border-gray-200 p-5 rounded-xl border-dashed">
                <h4 className="font-bold text-gray-700 flex items-center gap-2 mb-2"><TrendingUp size={18} /> MLOps Étape 2 — Améliorations Prévues</h4>
                <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                  <li>Intégration d'XGBoost et LightGBM.</li>
                  <li>Optimisation bayésienne des hyperparamètres avec Optuna.</li>
                  <li>Tracking des expériences avec MLflow.</li>
                  <li>Déploiement en API via FastAPI.</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div className="flex flex-col gap-8 animate-in fade-in">
              <div className="bg-white">
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'Linear Regression', R2: 0.968 },
                      { name: 'SVR', R2: -0.011 },
                      { name: 'Random Forest', R2: 0.990 },
                      { name: 'AdaBoost', R2: 0.914 },
                      { name: 'XGBoost', R2: 0.992 }
                    ]} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{fontWeight: 600}} />
                      <YAxis domain={[-0.2, 1.1]} ticks={[-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1.0]} />
                      <Tooltip formatter={(value) => value.toFixed(3)} />
                      <Legend verticalAlign="top" height={36} />
                      <Bar name="Score R² (Précision globale)" dataKey="R2" radius={[4, 4, 0, 0]}>
                        {[
                          { name: 'Linear Regression', R2: 0.968 },
                          { name: 'SVR', R2: -0.011 },
                          { name: 'Random Forest', R2: 0.990 },
                          { name: 'AdaBoost', R2: 0.914 },
                          { name: 'XGBoost', R2: 0.992 }
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.R2 > 0.9 ? '#6d52d8' : entry.R2 > 0 ? '#a78bfa' : '#f87171'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-[#fcfaff] p-6 rounded-xl text-sm border-l-4 border-cp-violet shadow-sm">
                <h4 className="font-bold text-cp-violet text-lg mb-2">Conclusion Expérimentale</h4>
                <p className="text-slate-600 mb-3 hover:text-slate-900 transition-colors">
                  Les modèles ensemblistes (<span className="font-bold text-cp-violet font-syne">Random Forest</span> et <span className="font-bold text-cp-violet font-syne">XGBoost</span>) surperforment largement avec une précision impressionnante (<span className="text-gray-900 font-bold">R² &gt; 0.99</span>). Ils parviennent à modéliser parfaitement les relations non-linéaires complexes d'un jeu de données fortement multidimensionnel.
                </p>
                <p className="text-slate-600 border-t border-cp-border pt-3">
                  À l'inverse, le modèle <span className="font-bold text-slate-800 font-syne">SVR</span> (Support Vector Regression) soumis aux hyperparamètres par défaut n'arrive pas à converger du tout sur cette échelle de prix monétaire (<span className="text-red-500 font-bold">R² négatif : erreur colossale</span>). Enfin, la <span className="font-bold font-syne">Régression Linéaire</span>, bien qu'efficace et rapide (<span className="text-gray-900 font-bold">R² ~ 0.968</span>), reste légèrement moins robuste face aux valeurs extrêmes inhérentes au marché automobile, ce qui renforce l'utilisation exclusive des arbres de décision pour la production finale.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// 6. Page: Guide
const GuidePage = () => {
  return (
    <div className="animate-in fade-in duration-300">
      <PageHeader 
        title="Guide d'utilisation" 
        subtitle="Comprendre l'application et ses prédictions" 
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-xl font-bold mb-4 flex items-center gap-2">
              <Info className="text-cp-violet" /> Comment ça marche ?
            </h3>
            <p className="text-gray-600 text-sm mb-4 leading-relaxed">
              Ce dashboard frontend simule les résultats d'un modèle de Machine Learning entraîné pour prédire les prix des véhicules d'occasion.
              <br/><br/>
              Modifiez simplement les curseurs et listes déroulantes de la page <strong>Prédiction</strong> pour voir le prix estimé se mettre à jour en temps réel.
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-xl font-bold mb-4">Architecture Technique</h3>
            <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5">
              <li><strong>Frontend:</strong> React 18, Tailwind CSS, Recharts</li>
              <li><strong>Composants:</strong> SPA (Single Page Application) gérant 4 vues avec requêtes simulées.</li>
              <li><strong>Formules:</strong> Les prédictions obéissent à un heuristique reflétant le gain ou la décote d'une feature réelle (l'âge réduit le prix, la marque premium l'augmente).</li>
            </ul>
          </div>
        </div>

        <div>
          <div className="bg-white p-6 rounded-2xl border border-cp-border">
            <h3 className="font-syne text-xl font-bold mb-4">Impact des caractéristiques</h3>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-100 uppercase text-xs text-gray-500">
                  <th className="py-2">Caractéristique</th>
                  <th className="py-2">Impact Prix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="py-3 font-medium flex items-center gap-2"><Clock size={14} className="text-red-500" /> Âge élevé</td>
                  <td className="py-3 text-red-500 font-bold">- Fort</td>
                </tr>
                <tr>
                  <td className="py-3 font-medium flex items-center gap-2"><MapPin size={14} className="text-red-500" /> Kilométrage important</td>
                  <td className="py-3 text-red-500 font-bold">- Modéré</td>
                </tr>
                <tr>
                  <td className="py-3 font-medium flex items-center gap-2"><Star size={14} className="text-green-500" /> Marque Premium</td>
                  <td className="py-3 text-green-500 font-bold">+ Très Fort</td>
                </tr>
                <tr>
                  <td className="py-3 font-medium flex items-center gap-2"><Zap size={14} className="text-green-500" /> Moteur Hybride</td>
                  <td className="py-3 text-green-500 font-bold">+ Fort</td>
                </tr>
                <tr>
                  <td className="py-3 font-medium flex items-center gap-2"><Settings size={14} className="text-green-500" /> Boîte Auto & Cuir</td>
                  <td className="py-3 text-green-500 font-bold">+ Léger</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};


// 6. TRAINING & MLFLOW PAGE (COMPLEX UI)
const MlflowTrainingPage = () => {
  // Section 1: Configuration
  const [algo, setAlgo] = useState('Random Forest');
  const [params, setParams] = useState({
    lr_reg: 'Aucune', lr_alpha: 1.0, lr_testAll: false,
    svr_kernel: 'RBF', svr_C: 1, svr_epsilon: 0.1, svr_testAll: false,
    rf_n: 100, rf_depth: 'None', rf_leaf: 2, rf_testAll: false,
    ada_n: 100, ada_lr: 0.05, ada_loss: 'linear', ada_testAll: false
  });
  
  // Section 2: Real-time progress
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  const [currentMetrics, setCurrentMetrics] = useState({ mae: 0, rmse: 0, r2: 0 });
  
  // Section 3: MLflow Runs History
  const [runs, setRuns] = useState([
    { id: 'run_8f3a', name: 'Random Forest (default)', algo: 'Random Forest', mae: 5102, rmse: 10072, r2: 0.6665, params: 'n_estimators=100', date: 'il y a 5 min' },
    { id: 'run_7ada', name: 'AdaBoost (default)', algo: 'AdaBoost', mae: 6240, rmse: 11280, r2: 0.6010, params: 'n_estimators=100, lr=0.05', date: 'il y a 12 min' },
    { id: 'run_2b9c', name: 'SVR (rbf, C=1)', algo: 'SVR', mae: 5902, rmse: 10775, r2: 0.5622, params: 'kernel=rbf, C=1', date: 'il y a 22 min' },
    { id: 'run_1e4d', name: 'Linear Regression', algo: 'Linear Regression', mae: 9495, rmse: 15062, r2: 0.2873, params: 'reg=Aucune', date: 'il y a 45 min' }
  ]);
  const [filterAlgo, setFilterAlgo] = useState('Tous');
  const [searchRun, setSearchRun] = useState('');

  // Scrolling logs ref
  const logsEndRef = useRef(null);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollTop = logsEndRef.current.scrollHeight;
    }
  }, [logs]);

  const handleStartTraining = () => {
    setIsTraining(true);
    setProgress(0);
    setLogs([]);
    setCurrentMetrics({ mae: 0, rmse: 0, r2: 0 });

    const now = () => new Date().toLocaleTimeString('fr-FR', {hour12:false});
    const addLog = (msg, delay) => setTimeout(() => setLogs(p => [...p, `[${now()}] ${msg}`]), delay);

    addLog('✅ Initialisation du backend MLflow...', 500);
    setProgress(10);
    addLog(`🔄 Chargement des données : 19 237 lignes...`, 1500);
    setProgress(30);
    
    let targetRunName = '';
    let targetMetrics = {};
    let paramsStr = '';

    if (algo === 'Linear Regression') {
      targetRunName = `LinearReg_${params.lr_reg}_alpha${params.lr_alpha}`;
      targetMetrics = { mae: 9495, rmse: 15062, r2: 0.2873 };
      paramsStr = `reg=${params.lr_reg}, alpha=${params.lr_alpha}`;
      addLog(`⚙️ Configuration : ${params.lr_reg} (alpha=${params.lr_alpha})`, 2500);
    } else if (algo === 'SVR') {
      targetRunName = `SVR_${params.svr_kernel}_C${params.svr_C}_eps${params.svr_epsilon}`;
      targetMetrics = { mae: 5902, rmse: 10775, r2: 0.5622 };
      paramsStr = `kernel=${params.svr_kernel}, C=${params.svr_C}, eps=${params.svr_epsilon}`;
      addLog(`⚙️ Configuration : Kernel=${params.svr_kernel}, C=${params.svr_C}, eps=${params.svr_epsilon}`, 2500);
      addLog(`⚠️ SVR entraîné sur un sample de 4000 lignes (optimisation CPU)`, 3500);
    } else if (algo === 'AdaBoost') {
      targetRunName = `AdaBoost_n${params.ada_n}_lr${params.ada_lr}_${params.ada_loss}`;
      targetMetrics = { mae: 6240, rmse: 11280, r2: 0.6010 };
      paramsStr = `n=${params.ada_n}, lr=${params.ada_lr}, loss=${params.ada_loss}`;
      addLog(`Configuration : n_estimators=${params.ada_n}, learning_rate=${params.ada_lr}, loss=${params.ada_loss}`, 2500);
      addLog(`AdaBoost corrige progressivement les erreurs des arbres precedents`, 3500);
    } else {
      targetRunName = `RF_n${params.rf_n}_depth${params.rf_depth}_leaf${params.rf_leaf}`;
      targetMetrics = { mae: 5102, rmse: 10072, r2: 0.6665 };
      paramsStr = `n=${params.rf_n}, depth=${params.rf_depth}, leaf=${params.rf_leaf}`;
      addLog(`⚙️ Configuration : n_estimators=${params.rf_n}, max_depth=${params.rf_depth}, min_samples_leaf=${params.rf_leaf}`, 2500);
    }

    setProgress(50);
    addLog(`⏳ Entraînement de l'algorithme ${algo} en cours...`, 4500);
    
    setTimeout(() => { setProgress(85); }, 6500);

    setTimeout(() => {
      addLog(`✅ Pipeline terminé. Calcul des métriques...`, 8000);
      setProgress(95);
      
      setCurrentMetrics(targetMetrics);
      addLog(`🎯 MAE=$${targetMetrics.mae.toLocaleString()} | RMSE=$${targetMetrics.rmse.toLocaleString()} | R²=${targetMetrics.r2}`, 9000);
      
      const newRunId = 'run_' + Math.floor(Math.random()*10000).toString(16);
      addLog(`📊 Run enregistré dans MLflow (ID: ${newRunId})`, 9500);
      
      setRuns(prev => [{
        id: newRunId,
        name: targetRunName,
        algo: algo,
        mae: targetMetrics.mae,
        rmse: targetMetrics.rmse,
        r2: targetMetrics.r2,
        params: paramsStr,
        date: 'À l\'instant'
      }, ...prev]);

      setProgress(100);
      setIsTraining(false);
    }, 10000);
  };

  const getR2Color = (r2) => {
    if (r2 < 0.40) return 'text-[#d94f4f] border-[#d94f4f]';
    if (r2 < 0.70) return 'text-[#f59e0b] border-[#f59e0b]';
    if (r2 >= 0.85) return 'text-[#6d52d8] border-[#6d52d8]';
    return 'text-[#1a9e6b] border-[#1a9e6b]'; // >= 0.70
  };
  
  const getAlgoColor = (algoName) => {
    if (algoName === 'Linear Regression') return 'text-blue-700 bg-blue-100';
    if (algoName === 'SVR') return 'text-orange-700 bg-orange-100';
    if (algoName === 'AdaBoost') return 'text-purple-700 bg-purple-100';
    return 'text-green-700 bg-green-100';
  };

  const bestR2 = Math.max(...runs.map(r => r.r2));
  const filteredRuns = runs.filter(r => (filterAlgo === 'Tous' || r.algo.includes(filterAlgo)) && r.name.toLowerCase().includes(searchRun.toLowerCase())).sort((a,b) => b.r2 - a.r2);

  // Chart data formatting
  const chartData = runs.map(r => ({ ...r, MAE: r.mae, R2: r.r2 })).sort((a,b) => a.R2 - b.R2);
  const timeData = [...runs].reverse().map((r, i) => ({ iteration: i+1, R2: r.r2, algo: r.algo }));

  return (
    <div className="animate-in fade-in duration-300 pb-10">
      <PageHeader title="Training & MLflow" subtitle="Expérience : Car_Price_Prediction_Tache3. Configuration des entraînements et historique complet." badge="Simulation MLOps" />

      {/* SECTION 1: CONFIGURATION DE L'ENTRAÎNEMENT */}
      <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm mb-8">
        <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2"><Sliders size={20} className="text-cp-violet" /> 1. Configuration de l'entraînement</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div onClick={() => !isTraining && setAlgo('Linear Regression')} className={`p-4 rounded-xl cursor-pointer border-2 transition-all ${algo === 'Linear Regression' ? 'border-[#6d52d8] bg-[#fcfaff]' : 'border-gray-200 hover:border-gray-300'}`}>
            <div className="flex justify-between items-center mb-2">
              <span className="font-syne font-bold">Régression Linéaire</span>
              <Activity size={18} className={algo === 'Linear Regression' ? 'text-[#6d52d8]' : 'text-gray-400'} />
            </div>
            <p className="text-xs text-gray-500">Modèle analytique direct de base. Pénalités de norme (Ridge/Lasso) disponibles.</p>
          </div>
          <div onClick={() => !isTraining && setAlgo('SVR')} className={`p-4 rounded-xl cursor-pointer border-2 transition-all ${algo === 'SVR' ? 'border-[#6d52d8] bg-[#fcfaff]' : 'border-gray-200 hover:border-gray-300'}`}>
            <div className="flex justify-between items-center mb-2">
              <span className="font-syne font-bold">SVR</span>
              <AlertCircle size={18} className={algo === 'SVR' ? 'text-[#6d52d8]' : 'text-gray-400'} />
            </div>
            <p className="text-xs text-gray-500">Support Vector Regression avec astuce du Kernel (Noyau). Complexe temporel élevé.</p>
          </div>
          <div onClick={() => !isTraining && setAlgo('Random Forest')} className={`p-4 rounded-xl cursor-pointer border-2 transition-all ${algo === 'Random Forest' ? 'border-[#6d52d8] bg-[#fcfaff]' : 'border-gray-200 hover:border-gray-300'}`}>
            <div className="flex justify-between items-center mb-2">
              <span className="font-syne font-bold">Random Forest</span>
              <Database size={18} className={algo === 'Random Forest' ? 'text-[#6d52d8]' : 'text-gray-400'} />
            </div>
            <p className="text-xs text-gray-500">Modèle ensembliste robuste par défaut. Limite drastiquement l'overfitting.</p>
          </div>
          <div onClick={() => !isTraining && setAlgo('AdaBoost')} className={`p-4 rounded-xl cursor-pointer border-2 transition-all ${algo === 'AdaBoost' ? 'border-[#6d52d8] bg-[#fcfaff]' : 'border-gray-200 hover:border-gray-300'}`}>
            <div className="flex justify-between items-center mb-2">
              <span className="font-syne font-bold">AdaBoost</span>
              <TrendingUp size={18} className={algo === 'AdaBoost' ? 'text-[#6d52d8]' : 'text-gray-400'} />
            </div>
            <p className="text-xs text-gray-500">Boosting sequentiel : chaque arbre corrige davantage les erreurs precedentes.</p>
          </div>
        </div>

        <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 mb-6 relative">
          <h4 className="text-sm font-bold text-gray-700 uppercase tracking-widest mb-4 border-b pb-2">Hyperparamètres ({algo})</h4>
          
          {algo === 'Linear Regression' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-2">Régularisation</label>
                <select value={params.lr_reg} onChange={e => setParams({...params, lr_reg: e.target.value})} disabled={isTraining} className="w-full text-sm p-2 rounded border focus:outline-none focus:border-cp-violet">
                  <option>Aucune</option><option>Ridge</option><option>Lasso</option>
                </select>
              </div>
              <div className={`${params.lr_reg === 'Aucune' ? 'opacity-50' : 'opacity-100'} transition-opacity`}>
                <label className="block text-xs font-bold text-gray-500 mb-2">Alpha (Pénalité)</label>
                <input type="range" min="0" max="4" step="1" disabled={isTraining || params.lr_reg === 'Aucune'} value={[0.01, 0.1, 1.0, 10.0, 100.0].indexOf(params.lr_alpha)} onChange={e => setParams({...params, lr_alpha: [0.01, 0.1, 1.0, 10.0, 100.0][e.target.value]})} className="w-full accent-cp-violet" />
                <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.lr_alpha}</div>
              </div>
              <div className="col-span-1 sm:col-span-2 pt-2 border-t border-gray-200 flex items-center gap-2">
                 <input type="checkbox" id="lr_all" disabled={isTraining} checked={params.lr_testAll} onChange={e => setParams({...params, lr_testAll: e.target.checked})} className="accent-cp-violet cursor-pointer h-4 w-4" />
                 <label htmlFor="lr_all" className="text-sm font-medium text-gray-700 cursor-pointer">Tester toutes les variantes possibles en Grid Search (6 configurations)</label>
              </div>
            </div>
          )}

          {algo === 'SVR' && (
            <div className="relative z-10">
              <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-3 text-xs text-yellow-800 font-medium">
                SVR entraîné sur 4000 exemples max pour des raisons de performance.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">Kernel</label>
                  <select value={params.svr_kernel} onChange={e => setParams({...params, svr_kernel: e.target.value})} disabled={isTraining} className="w-full text-sm p-2 rounded border focus:outline-none focus:border-cp-violet"><option>Linear</option><option>RBF</option></select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">C (Régularisation)</label>
                  <input type="range" min="0" max="5" step="1" disabled={isTraining} value={[0.1, 1, 10, 50, 100, 200].indexOf(Number(params.svr_C))} onChange={e => setParams({...params, svr_C: [0.1, 1, 10, 50, 100, 200][e.target.value]})} className="w-full accent-cp-violet" />
                  <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.svr_C}</div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">Epsilon</label>
                  <input type="range" min="0" max="3" step="1" disabled={isTraining} value={[0.01, 0.05, 0.1, 0.5].indexOf(Number(params.svr_epsilon))} onChange={e => setParams({...params, svr_epsilon: [0.01, 0.05, 0.1, 0.5][e.target.value]})} className="w-full accent-cp-violet" />
                  <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.svr_epsilon}</div>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-200 flex items-center gap-2">
                 <input type="checkbox" id="svr_all" disabled={isTraining} checked={params.svr_testAll} onChange={e => setParams({...params, svr_testAll: e.target.checked})} className="accent-cp-violet cursor-pointer h-4 w-4" />
                 <label htmlFor="svr_all" className="text-sm font-medium text-gray-700 cursor-pointer">Tester toutes les variantes possibles en Grid Search (5 configurations)</label>
              </div>
            </div>
          )}

          {algo === 'Random Forest' && (
            <div className="relative z-10">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">n_estimators</label>
                  <input type="range" min="0" max="4" step="1" disabled={isTraining} value={[50, 100, 200, 300, 500].indexOf(Number(params.rf_n))} onChange={e => setParams({...params, rf_n: [50, 100, 200, 300, 500][e.target.value]})} className="w-full accent-cp-violet" />
                  <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.rf_n}</div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">max_depth</label>
                  <input type="range" min="0" max="5" step="1" disabled={isTraining} value={['5', '10', '15', '20', '25', 'None'].indexOf(String(params.rf_depth))} onChange={e => setParams({...params, rf_depth: ['5', '10', '15', '20', '25', 'None'][e.target.value]})} className="w-full accent-cp-violet" />
                  <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.rf_depth}</div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">min_samples_leaf</label>
                  <input type="range" min="0" max="3" step="1" disabled={isTraining} value={[1, 2, 5, 10].indexOf(Number(params.rf_leaf))} onChange={e => setParams({...params, rf_leaf: [1, 2, 5, 10][e.target.value]})} className="w-full accent-cp-violet" />
                  <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.rf_leaf}</div>
                </div>
              </div>
               <div className="mt-6 pt-4 border-t border-gray-200 flex items-center gap-2">
                 <input type="checkbox" id="rf_all" disabled={isTraining} checked={params.rf_testAll} onChange={e => setParams({...params, rf_testAll: e.target.checked})} className="accent-cp-violet cursor-pointer h-4 w-4" />
                 <label htmlFor="rf_all" className="text-sm font-medium text-gray-700 cursor-pointer">Tester toutes les variantes (4 configurations)</label>
              </div>
            </div>
          )}
          {algo === 'AdaBoost' && (
            <div className="relative z-10">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">n_estimators</label>
                  <input type="range" min="0" max="4" step="1" disabled={isTraining} value={[50, 100, 150, 200, 300].indexOf(Number(params.ada_n))} onChange={e => setParams({...params, ada_n: [50, 100, 150, 200, 300][e.target.value]})} className="w-full accent-cp-violet" />
                  <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.ada_n}</div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">learning_rate</label>
                  <input type="range" min="0" max="4" step="1" disabled={isTraining} value={[0.01, 0.05, 0.1, 0.5, 1.0].indexOf(Number(params.ada_lr))} onChange={e => setParams({...params, ada_lr: [0.01, 0.05, 0.1, 0.5, 1.0][e.target.value]})} className="w-full accent-cp-violet" />
                  <div className="text-center text-xs font-bold mt-1 text-cp-violet">{params.ada_lr}</div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2">loss</label>
                  <select value={params.ada_loss} onChange={e => setParams({...params, ada_loss: e.target.value})} disabled={isTraining} className="w-full text-sm p-2 rounded border focus:outline-none focus:border-cp-violet">
                    <option>linear</option><option>square</option><option>exponential</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-200 flex items-center gap-2">
                 <input type="checkbox" id="ada_all" disabled={isTraining} checked={params.ada_testAll} onChange={e => setParams({...params, ada_testAll: e.target.checked})} className="accent-cp-violet cursor-pointer h-4 w-4" />
                 <label htmlFor="ada_all" className="text-sm font-medium text-gray-700 cursor-pointer">Tester plusieurs couples n_estimators / learning_rate</label>
              </div>
            </div>
          )}
        </div>

        <button 
          onClick={handleStartTraining} 
          disabled={isTraining}
          className={`w-full py-4 rounded-xl flex justify-center items-center gap-2 font-syne font-bold text-lg text-white transition-all shadow-md active:scale-[0.99] ${isTraining ? 'bg-gray-400 shadow-none' : 'bg-[#6d52d8] hover:bg-[#5839c4] hover:shadow-lg'}`}
        >
          {isTraining ? <Settings className="animate-spin" size={20} /> : (progress === 100 ? <Check size={20} /> : <Play size={20} />)}
          {isTraining ? '⏳ Entraînement en cours...' : (progress === 100 ? '✅ Entraînement terminé (Recommencer)' : "Lancer l'entraînement")}
        </button>
      </div>

      {/* SECTION 2: PROGRESSION EN TEMPS RÉEL */}
      {(progress > 0 || logs.length > 0) && (
        <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm mb-8">
          <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2"><Activity size={20} className="text-cp-violet" /> 2. Progression en Temps Réel</h3>
          
          <div className="mb-4">
            <div className="flex justify-between text-xs font-bold text-gray-500 mb-1">
              <span>{isTraining ? `Exécution de la configuration MLflow...` : 'Terminé avec succès.'}</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-[#6d52d8] h-2 rounded-full transition-all duration-[800ms] ease-out" style={{width: `${progress}%`}}></div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 relative border border-[#0f0f11] rounded-xl overflow-hidden shadow-sm">
              <div className="bg-[#1c1c21] p-2 flex justify-between items-center border-b border-[#2a2a32]">
                 <div className="flex gap-1.5"><div className="w-3 h-3 rounded-full bg-red-400"></div><div className="w-3 h-3 rounded-full bg-amber-400"></div><div className="w-3 h-3 rounded-full bg-green-400"></div></div>
                 <button onClick={() => setLogs([])} className="text-[10px] uppercase font-bold text-gray-400 hover:text-white transition-colors tracking-wide">Effacer logs</button>
              </div>
              <div ref={logsEndRef} className="bg-[#0f0f11] font-mono text-[11px] sm:text-xs text-[#0f0] p-4 h-48 overflow-y-auto space-y-1.5 shadow-inner leading-relaxed">
                {logs.length === 0 ? <span className="opacity-50">En attente des logs...</span> : logs.map((l, i) => (<div key={i} className="animate-in fade-in slide-in-from-left-2">{l}</div>))}
              </div>
            </div>
            
            <div className="flex flex-col gap-3 justify-center">
              <div className={`bg-white border rounded-xl p-3 flex justify-between items-center transition-all duration-500 border-gray-200`}>
                <span className="text-xs font-bold text-gray-500 uppercase">MAE ($)</span>
                <span className="font-syne font-bold text-xl">{currentMetrics.mae > 0 ? '$' + currentMetrics.mae.toLocaleString() : '---'}</span>
              </div>
              <div className={`bg-white border rounded-xl p-3 flex justify-between items-center transition-all duration-500 border-gray-200`}>
                <span className="text-xs font-bold text-gray-500 uppercase">RMSE ($)</span>
                <span className="font-syne font-bold text-xl">{currentMetrics.rmse > 0 ? '$' + currentMetrics.rmse.toLocaleString() : '---'}</span>
              </div>
              <div className={`bg-white border-2 rounded-xl p-4 flex justify-between items-center transition-all duration-700 ${currentMetrics.r2 !== 0 ? getR2Color(currentMetrics.r2) : 'border-gray-200 text-gray-800'}`}>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Score R²</span>
                  <span className="text-[10px] font-bold mt-1 opacity-75">
                    {currentMetrics.r2 === 0 ? '' : currentMetrics.r2 < 0.40 ? 'Modèle Faible' : currentMetrics.r2 < 0.70 ? 'Modèle Moyen' : currentMetrics.r2 >= 0.85 ? 'Excellent' : 'Modèle Bon'}
                  </span>
                </div>
                <span className="font-syne font-extrabold text-3xl shadow-sm">{currentMetrics.r2 !== 0 ? currentMetrics.r2.toFixed(4) : '---'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: MLFLOW RÉSULTATS */}
      <div className="bg-white rounded-2xl border border-cp-border shadow-sm mb-8 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between md:items-center gap-4 bg-gray-50/50">
          <h3 className="font-syne text-lg font-bold flex items-center gap-2"><Database size={20} className="text-cp-violet" /> 3. Résultats MLflow</h3>
          
          <div className="flex gap-3 items-center flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
              <input type="text" placeholder="Nom du run..." value={searchRun} onChange={(e) => setSearchRun(e.target.value)} className="pl-9 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-cp-violet w-40" />
            </div>
            <div className="flex bg-gray-200/50 p-1 rounded-lg">
              {['Tous', 'Linear', 'SVR', 'Forest', 'AdaBoost'].map(f => (
                <button key={f} onClick={() => setFilterAlgo(f)} className={`px-4 py-1.5 text-xs font-bold rounded-md transition-shadow ${filterAlgo===f ? 'bg-white shadow-sm text-slate-800' : 'text-gray-500 hover:text-gray-700'}`}>{f}</button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto min-h-[250px]">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead>
              <tr className="bg-white text-gray-400 uppercase text-[10px] tracking-wider border-b border-gray-100">
                <th className="px-6 py-4 font-bold">Run Name</th>
                <th className="px-6 py-4 font-bold">Algo</th>
                <th className="px-6 py-4 font-bold">Paramètres clés</th>
                <th className="px-6 py-4 font-bold">MAE</th>
                <th className="px-6 py-4 font-bold">RMSE</th>
                <th className="px-6 py-4 font-bold">R²</th>
                <th className="px-6 py-4 font-bold">Date</th>
                <th className="px-6 py-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredRuns.map((r) => {
                const isBest = r.r2 === bestR2 && r.r2 > 0;
                return (
                  <tr key={r.id} className={`transition-colors hover:bg-gray-50 ${isBest ? 'bg-[#f0eeff]' : ''}`}>
                    <td className="px-6 py-4 font-medium text-[13px] flex items-center gap-2 text-slate-700">
                       {r.name}
                       {isBest && <span className="bg-cp-violet text-white text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded shadow-sm">Meilleur</span>}
                    </td>
                    <td className="px-6 py-4"><span className={`font-bold px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider ${getAlgoColor(r.algo)}`}>{r.algo}</span></td>
                    <td className="px-6 py-4 font-mono text-[11px] text-gray-500">{r.params}</td>
                    <td className="px-6 py-4">${r.mae.toLocaleString()}</td>
                    <td className="px-6 py-4">${r.rmse.toLocaleString()}</td>
                    <td className={`px-6 py-4 font-bold font-syne ${r.r2 > 0.85 ? 'text-cp-violet' : r.r2 >= 0.70 ? 'text-[#1a9e6b]' : r.r2 >= 0.40 ? 'text-[#f59e0b]' : 'text-[#d94f4f]'}`}>{r.r2.toFixed(4)}</td>
                    <td className="px-6 py-4 text-xs text-gray-400">{r.date}</td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-[11px] font-bold text-gray-700 bg-white border border-gray-200 hover:border-cp-violet hover:text-cp-violet shadow-sm px-3 py-1.5 rounded-md transition-colors">
                        Utiliser ce modèle
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredRuns.length === 0 && (
                 <tr>
                    <td colSpan="8" className="text-center py-10 text-gray-400">Aucun run MLflow ne correspond à vos filtres.</td>
                 </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-gray-50 text-xs text-gray-500 border-t border-gray-100 flex justify-between items-center rounded-b-2xl">
          <span><strong>{runs.length} runs</strong> au total dans MLflow</span>
          <span>Meilleur R² : <strong className="text-cp-violet">{bestR2.toFixed(4)}</strong></span>
        </div>
      </div>

      {/* SECTION 4: COMPARAISON VISUELLE DES RUNS */}
      <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm mb-4">
        <h3 className="font-syne text-lg font-bold mb-6 flex items-center gap-2"><BarChart2 size={20} className="text-cp-violet" /> 4. Comparaison Visuelle des Runs</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
          
          {/* Chart 1: Bar Chart R2 */}
          <div className="h-[320px]">
            <h4 className="text-center text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-4">Bar chart R² par run</h4>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={[...chartData].reverse()} margin={{left: 0, right: 30}}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                <XAxis type="number" domain={[0, 1.0]} tick={{fontSize: 10}} />
                <YAxis dataKey="name" type="category" hide />
                <Tooltip formatter={v => v.toFixed(4)} cursor={{fill: '#fcfaff'}} />
                <ReferenceLine x={0.70} stroke="#d94f4f" strokeDasharray="3 3" label={{position: 'top', value: 'Objectif (>0.7)', fill:'#d94f4f', fontSize:10, fontWeight: 'bold'}} />
                <Bar dataKey="R2" radius={[0, 4, 4, 0]} label={{position:'right', fill:'#777', fontSize:10, fontWeight: 'bold', formatter: (v)=>v.toFixed(3)}}>
                  {[...chartData].reverse().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.algo === 'Random Forest' ? '#1a9e6b' : entry.algo === 'AdaBoost' ? '#8b5cf6' : entry.algo === 'SVR' ? '#f59e0b' : '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 2: Scatter MAE vs R2 */}
          <div className="h-[320px] relative">
             <h4 className="text-center text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-4">Scatter plot MAE vs R²</h4>
             {/* Target Zone overlay manually computed relative approx - since recharts reference areas are complex */}
             <div className="absolute top-[15%] right-[5%] w-[35%] h-[40%] bg-emerald-500/10 border border-emerald-500/30 rounded z-0 pointer-events-none flex items-center justify-center text-center">
                 <span className="text-[10px] font-bold text-emerald-700/50 uppercase leading-tight">Zone Optimale<br/>(R²&gt;0.7, MAE&lt;3000)</span>
             </div>
             
             <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" dataKey="R2" name="Score R²" domain={[0, 1]} tick={{fontSize: 10}} label={{value: 'Score R² (↗)', position: 'bottom', offset: -5, fontSize:10, fontWeight:'bold', fill:'#888'}} />
                <YAxis type="number" dataKey="MAE" name="Erreur MAE" domain={[3000, 10000]} tick={{fontSize: 10}} label={{value: 'MAE en $ (↘)', angle: -90, position: 'insideLeft', fontSize:10, fontWeight:'bold', fill:'#888', offset: 10}} reversed />
                <ZAxis type="category" dataKey="name" name="Run" />
                <Tooltip cursor={{strokeDasharray: '3 3'}} formatter={(v) => v.toLocaleString()} contentStyle={{borderRadius: '8px', border: '1px solid #eee', fontSize: '12px', zIndex: 100}} />
                <Legend iconSize={10} wrapperStyle={{fontSize: 11, paddingBottom: 10}} verticalAlign="top" />
                <Scatter name="Random Forest" data={chartData.filter(d=>d.algo==='Random Forest')} fill="#1a9e6b" shape="circle" />
                <Scatter name="AdaBoost" data={chartData.filter(d=>d.algo==='AdaBoost')} fill="#8b5cf6" shape="diamond" />
                <Scatter name="SVR" data={chartData.filter(d=>d.algo==='SVR')} fill="#f59e0b" shape="square" />
                <Scatter name="Linear Reg" data={chartData.filter(d=>d.algo==='Linear Regression')} fill="#3b82f6" shape="triangle" />
              </ScatterChart>
             </ResponsiveContainer>
          </div>

          {/* Chart 3: Line Chart Timeline */}
          <div className="md:col-span-2 h-[280px] mt-4 border-t border-gray-100 pt-8">
             <h4 className="text-center text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-4">Évolution Temporelle des scores R²</h4>
             <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="iteration" label={{value: "Ordre chronologique des expériences", position: "bottom", offset: -5, fontSize:10, fontWeight: 'bold'}} tick={{fontSize:10}} />
                  <YAxis domain={[0, 1]} tick={{fontSize:10}} />
                  <Tooltip contentStyle={{borderRadius: '8px', fontSize: '12px'}} formatter={(v) => v.toFixed(4)} />
                  <Line type="monotone" name="Historique Score R²" dataKey="R2" stroke="#6d52d8" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{r: 6}} />
                </LineChart>
             </ResponsiveContainer>
          </div>

        </div>
      </div>
    </div>
  );
};


// 7. Page: Task 4 Interpretation
const Task4Page = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('residuals');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setError(null);
    try {
      const res = await getTache4Analysis();
      if (res.status === 'success' || res.residuals) {
        setData(res);
      } else {
        throw new Error("Format de données invalide du backend.");
      }
    } catch (err) {
      console.error(err);
      setError("Impossible de charger les données d'analyse. Assurez-vous que le backend est démarré et que le modèle Random Forest est entraîné.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 bg-white rounded-2xl border border-cp-border shadow-sm">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-cp-violet mb-6"></div>
        <p className="text-slate-800 font-syne font-bold text-lg">Calcul de l'interprétabilité en cours...</p>
        <p className="text-gray-500 text-sm mt-2 max-w-md text-center">
          Nous entraînons ou évaluons le Random Forest, générons les distributions d'erreurs, calculons les impacts variables et analysons le biais/variance.
        </p>
        <span className="text-xs text-gray-400 mt-2 italic">(Premier chargement : 1-2s)</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50/50 border-2 border-red-100 rounded-2xl p-10 text-center my-10 max-w-2xl mx-auto shadow-sm animate-in fade-in duration-300">
        <AlertTriangle className="text-red-500 mx-auto mb-4" size={48} />
        <h4 className="text-xl font-syne font-extrabold text-red-900 mb-3">Erreur de connexion API</h4>
        <p className="text-sm text-red-700 mb-8 leading-relaxed">{error}</p>
        <div className="flex justify-center gap-4">
          <button onClick={() => fetchData()} className="px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 shadow-md transition-all flex items-center gap-2">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Réessayer
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'residuals', label: '1. Résidus & Erreurs', icon: <Search size={18} /> },
    { id: 'metrics', label: '2. Performances', icon: <Activity size={18} /> },
    { id: 'impact', label: '3. Impact Marginal', icon: <Sliders size={18} /> },
    { id: 'importance', label: '4. Importance', icon: <BarChart2 size={18} /> },
    { id: 'bias_variance', label: '5. Biais vs Variance', icon: <TrendingUp size={18} /> },
    { id: 'baseline', label: '6. Arbre vs RF', icon: <Database size={18} /> }
  ];

  const getVerdictBadge = (verdict) => {
    switch (verdict) {
      case 'UNDERFITTING':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-full border border-amber-200">Underfitting (Biais Fort)</span>;
      case 'OVERFITTING':
        return <span className="bg-red-100 text-red-800 text-[10px] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-full border border-red-200">Overfitting (Variance)</span>;
      case 'EQUILIBRE':
      default:
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-full border border-emerald-200">Optimal (Équilibré)</span>;
    }
  };

  return (
    <div className="animate-in fade-in duration-300 pb-16">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <PageHeader 
          title="Interprétation & Analyse" 
          subtitle="Analyse approfondie du modèle Random Forest (Tâche 4)" 
          badge="Tâche 4"
        />
        <a
          href={TACHE4_NOTEBOOK_URL}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white hover:border-cp-violet hover:text-cp-violet rounded-xl shadow-sm text-sm font-bold transition-all"
        >
          <BookOpen size={14} />
          Notebook complet
        </a>
        <button 
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white hover:border-cp-violet hover:text-cp-violet rounded-xl shadow-sm text-sm font-bold transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin text-cp-violet" : ""} />
          {refreshing ? "Mise à jour..." : "Rafraîchir les données"}
        </button>
      </div>

      {/* Horizontal Tab Navigation */}
      <div className="flex flex-wrap bg-gray-200/50 p-1.5 rounded-2xl mb-8 gap-1.5 border border-gray-200/40">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-xs md:text-sm font-bold rounded-xl transition-all ${
              activeTab === tab.id 
                ? 'bg-white text-cp-violet shadow-sm border border-gray-200/60' 
                : 'text-gray-500 hover:text-slate-800 hover:bg-white/40'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT PANELS */}
      
      {/* 1. RESIDUALS */}
      {activeTab === 'residuals' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm">
            <h3 className="font-syne text-lg font-bold mb-3 flex items-center gap-2 text-slate-800"><Search className="text-cp-violet" /> 1. Analyse des Résidus ($y - \hat{y}$)</h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              L'analyse des résidus permet de vérifier la validité de nos hypothèses de régression. Pour un modèle optimal, 
              les résidus doivent être distribués de façon normale (centrés autour de zéro) et présenter une variance uniforme (homoscédasticité).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Erreur Moyenne (Biais)</span>
                <p className="font-syne font-extrabold text-2xl text-slate-800 mt-1">${data.residuals.mean.toLocaleString('fr-FR', {maximumFractionDigits: 2})}</p>
                <span className="text-[10px] text-gray-400 block mt-1">Cible idéale : $0.00</span>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Médiane des erreurs</span>
                <p className="font-syne font-extrabold text-2xl text-slate-800 mt-1">${data.residuals.median.toLocaleString('fr-FR', {maximumFractionDigits: 2})}</p>
                <span className="text-[10px] text-gray-400 block mt-1">Erreur médiane sur l'évaluation</span>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Écart-Type des Résidus</span>
                <p className="font-syne font-extrabold text-2xl text-slate-800 mt-1">${data.residuals.std.toLocaleString('fr-FR', {maximumFractionDigits: 2})}</p>
                <span className="text-[10px] text-gray-400 block mt-1">Dispersion typique des erreurs</span>
              </div>
              <div className="bg-red-50/50 border border-red-100 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-red-500 tracking-wider">Hétéroscédasticité</span>
                <p className="font-syne font-extrabold text-2xl text-red-600 mt-1">
                  {data.residuals.variance_by_tranche.length > 1 && 
                   data.residuals.variance_by_tranche[data.residuals.variance_by_tranche.length - 1].std / 
                   data.residuals.variance_by_tranche[0].std > 1.4 ? 'Forte' : 'Faible'}
                </p>
                <span className="text-[10px] text-red-400 block mt-1">L'erreur grandit avec le prix</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Histogram */}
              <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm">
                <h4 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-1.5 justify-center">
                  <span>A. Histogramme des Résidus</span>
                  <span className="text-[10px] font-normal text-gray-400 uppercase tracking-widest">(Distribution & Normalité)</span>
                </h4>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.residuals.distribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" vertical={false} />
                      <XAxis dataKey="bin" tick={{fontSize: 10}} tickFormatter={v => `$${v/1000}k`} />
                      <YAxis tick={{fontSize: 10}} />
                      <Tooltip formatter={(v) => [`${v} voitures`, 'Fréquence']} labelFormatter={(l) => `Erreur : $${l}`} />
                      <Bar dataKey="count" fill="#6d52d8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-400 mt-3 text-center">
                  Une forme de cloche symétrique centrée sur 0 atteste de la normalité de la distribution des erreurs.
                </p>
              </div>

              {/* Heteroscedasticity scatter */}
              <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm">
                <h4 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-1.5 justify-center">
                  <span>B. Résidus vs Prix Prédit</span>
                  <span className="text-[10px] font-normal text-gray-400 uppercase tracking-widest">(Hétéroscédasticité)</span>
                </h4>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
                      <XAxis type="number" dataKey="predicted" name="Prix Prédit" tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} label={{value: "Prix prédit", position: "bottom", offset: -3, fontSize: 10}} />
                      <YAxis type="number" dataKey="residual" name="Résidu" tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} label={{value: "Erreur (Réel - Prédit)", angle: -90, position: "insideLeft", fontSize: 10}} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v, name) => [name === 'Prix Prédit' ? `$${v.toLocaleString()}` : `$${v.toLocaleString()}`, name]} />
                      <Scatter name="Véhicules" data={data.residuals.heteroscedasticity} fill="#f59e0b" fillOpacity={0.6} />
                      <ReferenceLine y={0} stroke="#334155" strokeWidth={1.5} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-400 mt-3 text-center">
                  L'évasement du nuage de points pour les prix élevés confirme que l'erreur s'accroît sur le segment Premium.
                </p>
              </div>

              {/* QQ Plot */}
              <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm">
                <h4 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-1.5 justify-center">
                  <span>C. Normal Q-Q Plot</span>
                  <span className="text-[10px] font-normal text-gray-400 uppercase tracking-widest">(Comparaison théorique)</span>
                </h4>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
                      <XAxis type="number" dataKey="theoretical" name="Quantiles Théoriques" tick={{fontSize: 10}} label={{value: "Quantiles Théoriques (Loi Normale)", position: "bottom", offset: -3, fontSize: 10}} />
                      <YAxis type="number" dataKey="sample" name="Quantiles Observés" tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} label={{value: "Résidus triés ($)", angle: -90, position: "insideLeft", fontSize: 10}} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Scatter name="Résidus" data={data.residuals.qq_data} fill="#3b82f6" fillOpacity={0.6} />
                      {/* Mathematical diagonal line matching std deviation of residuals */}
                      <ReferenceLine segment={[{ x: -2.5, y: -2.5 * data.residuals.std }, { x: 2.5, y: 2.5 * data.residuals.std }]} stroke="#ef4444" strokeWidth={2} strokeDasharray="4 4" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-400 mt-3 text-center">
                  Les points doivent idéalement s'aligner sur la diagonale rouge. L'écart aux extrémités indique des valeurs atypiques.
                </p>
              </div>

              {/* Order index */}
              <div className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm">
                <h4 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-1.5 justify-center">
                  <span>D. Erreurs par Observation</span>
                  <span className="text-[10px] font-normal text-gray-400 uppercase tracking-widest">(Indépendance temporelle)</span>
                </h4>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
                      <XAxis type="number" dataKey="index" name="Observation" tick={{fontSize: 10}} />
                      <YAxis type="number" dataKey="residual" name="Résidu" tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} />
                      <Tooltip cursor={{ strokeDasharray: '1 1' }} />
                      <Scatter name="Observations" data={data.residuals.chronological} fill="#8b5cf6" fillOpacity={0.5} />
                      <ReferenceLine y={0} stroke="#334155" strokeWidth={1.5} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-400 mt-3 text-center">
                  Visualise l'absence d'autocorrélation temporelle. Les erreurs oscillent de façon aléatoire autour de l'axe central.
                </p>
              </div>
            </div>

            <div className="mt-8 bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex gap-3 items-start">
              <Info className="text-blue-500 shrink-0 mt-0.5" size={18} />
              <div>
                <h5 className="font-bold text-sm text-blue-900">Shapiro-Wilk Test Diagnostic</h5>
                <p className="text-xs text-blue-800 leading-relaxed mt-1">
                  Statistique W = <strong className="font-mono">{data.residuals.shapiro_stat.toFixed(4)}</strong> (p-valeur = <strong className="font-mono">{data.residuals.shapiro_p < 0.0001 ? "< 0.0001" : data.residuals.shapiro_p.toFixed(4)}</strong>). 
                  La p-valeur très faible rejette l'hypothèse nulle de normalité stricte. Ceci est normal pour de grands jeux de données immobilières ou automobiles où subsistent des erreurs de prédiction importantes sur quelques véhicules d'exception.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-500"></span> 1. Distribution Normale ?
                </h5>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Non, pas strictement normale.</strong> L'histogramme montre une cloche centrée autour de 0, mais le test de Shapiro-Wilk (p &lt; 0.0001) rejette la normalité pure. Ceci est causé par des <strong>queues épaisses (outliers)</strong>, c'est-à-dire de grosses erreurs de prédiction sur des modèles rares de véhicules.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-orange-500"></span> 2. Présence de Patterns (Hétéroscédasticité) ?
                </h5>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Oui, forte hétéroscédasticité.</strong> Le nuage de points s'évase pour les prix élevés. L'incertitude du modèle augmente sur les véhicules haut de gamme (&gt; 40 000 $) où l'écart-type des résidus est 2 à 3 fois supérieur à celui du segment économique.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. PERFORMANCE METRICS */}
      {activeTab === 'metrics' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2 text-slate-800"><Activity className="text-cp-violet" /> 2. Métriques de Performance & Biais de Généralisation</h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-8">
              Évaluation comparative des performances sur les ensembles d'Entraînement (Train), de Validation (Val) et de Test.
              Un modèle robuste garde des métriques très proches sur la validation et le test, signe d'une excellente généralisation.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {/* Train set */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-slate-800 text-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider flex justify-between">
                  <span>Train Set</span>
                  <span className="opacity-75">80% Train</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center text-sm border-b border-gray-200/60 pb-1.5">
                    <span className="text-gray-500">MAE (Erreur abs.)</span>
                    <strong className="text-slate-700 font-mono">${data.metrics.train.mae.toLocaleString('fr-FR', {maximumFractionDigits: 1})}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b border-gray-200/60 pb-1.5">
                    <span className="text-gray-500">RMSE (Erreur quadr.)</span>
                    <strong className="text-slate-700 font-mono">${data.metrics.train.rmse.toLocaleString('fr-FR', {maximumFractionDigits: 1})}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">R² Score</span>
                    <strong className="text-cp-violet font-syne">{(data.metrics.train.r2).toFixed(5)}</strong>
                  </div>
                </div>
              </div>

              {/* Val set */}
              <div className="bg-[#fcfaff] border-2 border-cp-border-light rounded-2xl overflow-hidden shadow-sm relative">
                <div className="absolute top-2 right-2 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cp-violet opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cp-violet"></span>
                </div>
                <div className="bg-cp-dark text-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider flex justify-between">
                  <span>Validation Set</span>
                  <span className="text-cp-violet-light font-extrabold">15% Val</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center text-sm border-b border-gray-200/60 pb-1.5">
                    <span className="text-gray-500">MAE (Erreur abs.)</span>
                    <strong className="text-slate-700 font-mono">${data.metrics.val.mae.toLocaleString('fr-FR', {maximumFractionDigits: 1})}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b border-gray-200/60 pb-1.5">
                    <span className="text-gray-500">RMSE (Erreur quadr.)</span>
                    <strong className="text-slate-700 font-mono">${data.metrics.val.rmse.toLocaleString('fr-FR', {maximumFractionDigits: 1})}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">R² Score</span>
                    <strong className="text-cp-violet font-syne">{(data.metrics.val.r2).toFixed(5)}</strong>
                  </div>
                </div>
              </div>

              {/* Test set */}
              <div className="bg-emerald-50/20 border border-emerald-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-emerald-800 text-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider flex justify-between">
                  <span>Test Set (Inconnu)</span>
                  <span className="opacity-75">15% Test</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center text-sm border-b border-gray-200/60 pb-1.5">
                    <span className="text-gray-500">MAE (Erreur abs.)</span>
                    <strong className="text-slate-700 font-mono">${data.metrics.test.mae.toLocaleString('fr-FR', {maximumFractionDigits: 1})}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b border-gray-200/60 pb-1.5">
                    <span className="text-gray-500">RMSE (Erreur quadr.)</span>
                    <strong className="text-slate-700 font-mono">${data.metrics.test.rmse.toLocaleString('fr-FR', {maximumFractionDigits: 1})}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">R² Score</span>
                    <strong className="text-emerald-700 font-syne">{(data.metrics.test.r2).toFixed(5)}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Errors Comparison chart */}
              <div className="bg-white border border-gray-100 p-5 rounded-xl">
                <h4 className="font-bold text-sm text-slate-700 mb-4 text-center">Erreurs Moyennes (MAE & RMSE) en $</h4>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'Train Set', MAE: data.metrics.train.mae, RMSE: data.metrics.train.rmse },
                      { name: 'Validation Set', MAE: data.metrics.val.mae, RMSE: data.metrics.val.rmse },
                      { name: 'Test Set', MAE: data.metrics.test.mae, RMSE: data.metrics.test.rmse }
                    ]} margin={{left: -10}}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{fontSize: 11}} />
                      <YAxis tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} />
                      <Tooltip formatter={v => [`$${Math.round(v).toLocaleString()}`, 'Erreur']} />
                      <Legend iconSize={12} wrapperStyle={{fontSize: 11}} />
                      <Bar dataKey="MAE" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="RMSE" fill="#6d52d8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* R2 Score chart */}
              <div className="bg-white border border-gray-100 p-5 rounded-xl">
                <h4 className="font-bold text-sm text-slate-700 mb-4 text-center">Ajustement global (Score R²)</h4>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'Train Set', R2: data.metrics.train.r2 },
                      { name: 'Validation Set', R2: data.metrics.val.r2 },
                      { name: 'Test Set', R2: data.metrics.test.r2 }
                    ]} margin={{left: -10}}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{fontSize: 11}} />
                      <YAxis domain={[0, 1.0]} tick={{fontSize: 10}} />
                      <Tooltip formatter={v => [v.toFixed(5), 'R²']} />
                      <Bar dataKey="R2" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="mt-8 bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 flex gap-3">
              <Check className="text-emerald-500 shrink-0 mt-0.5" size={18} />
              <div>
                <h5 className="font-bold text-sm text-emerald-900">Bilan d'évaluation</h5>
                <p className="text-xs text-emerald-800 leading-relaxed mt-1">
                  Les scores de validation et de test sont extrêmement proches (R² de <strong>{data.metrics.val.r2.toFixed(4)}</strong> vs <strong>{data.metrics.test.r2.toFixed(4)}</strong>), 
                  indiquant un modèle stable sans fuite de données et qui n'a pas sur-appris ses critères de décision.
                </p>
              </div>
            </div>

            <div className="mt-6 bg-slate-50 border border-slate-100 rounded-xl p-5">
              <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-3">Quelle métrique est la plus informative ?</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-white border border-gray-100 p-3 rounded-lg shadow-sm">
                  <span className="font-extrabold text-cp-violet block mb-1">MAE (~${Math.round(data.metrics.val.mae).toLocaleString()})</span>
                  <p className="text-slate-600 leading-relaxed">
                    <strong>La plus informative.</strong> Elle donne l'erreur moyenne directement en dollars (ex. ~5 100$). Elle est simple à comprendre pour le métier et n'est pas faussée par les anomalies extrêmes.
                  </p>
                </div>
                <div className="bg-white border border-gray-100 p-3 rounded-lg shadow-sm">
                  <span className="font-extrabold text-slate-700 block mb-1">RMSE (~${Math.round(data.metrics.val.rmse).toLocaleString()})</span>
                  <p className="text-slate-600 leading-relaxed">
                    <strong>Pénalise les grands écarts.</strong> Sensible aux outliers (voitures de luxe mal prédites), ce qui explique pourquoi elle est presque deux fois supérieure à la MAE.
                  </p>
                </div>
                <div className="bg-white border border-gray-100 p-3 rounded-lg shadow-sm">
                  <span className="font-extrabold text-emerald-700 block mb-1">R² ({data.metrics.val.r2.toFixed(4)})</span>
                  <p className="text-slate-600 leading-relaxed">
                    <strong>Pouvoir explicatif.</strong> Indique que notre modèle de forêt aléatoire explique environ 66.6% de la variabilité des prix du dataset.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. VARIABLE IMPACTS (Q3) */}
      {activeTab === 'impact' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2 text-slate-800"><Sliders className="text-cp-violet" /> 3. Impact Marginal des Caractéristiques</h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              Cette vue analyse comment des variations spécifiques sur un véhicule de référence (calculé à partir des médianes et modes du dataset) 
              font fluctuer le prix prédit. C'est l'équivalent d'un Partial Dependence Plot (PDP) local.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch mb-8">
              {/* Reference Vehicle specifications */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 lg:col-span-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-sm text-slate-800 border-b border-gray-200 pb-2 mb-3">Véhicule de Référence</h4>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-3 text-xs">
                    <div>
                      <span className="text-gray-400 block font-semibold uppercase text-[9px]">Année</span>
                      <strong className="text-slate-700">{data.reference_vehicle.details.year}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block font-semibold uppercase text-[9px]">Kilométrage</span>
                      <strong className="text-slate-700">{data.reference_vehicle.details.mileage.toLocaleString()} km</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block font-semibold uppercase text-[9px]">Cylindrée</span>
                      <strong className="text-slate-700">{data.reference_vehicle.details.engineVol}L</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block font-semibold uppercase text-[9px]">Boîte de vitesse</span>
                      <strong className="text-slate-700">{data.reference_vehicle.details.gear}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block font-semibold uppercase text-[9px]">Marque</span>
                      <strong className="text-slate-700">{data.reference_vehicle.details.manufacturer}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block font-semibold uppercase text-[9px]">Carrosserie</span>
                      <strong className="text-slate-700">{data.reference_vehicle.details.category}</strong>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 pt-4 border-t border-gray-200 text-center">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Prix Prédit de Référence</span>
                  <span className="font-syne font-extrabold text-3xl text-cp-violet-dark shadow-sm">
                    ${data.reference_vehicle.predicted_price.toLocaleString('fr-FR', {maximumFractionDigits: 0})}
                  </span>
                </div>
              </div>

              {/* Chart of impacts */}
              <div className="lg:col-span-2 bg-white border border-gray-100 p-4 rounded-xl flex flex-col">
                <h4 className="font-bold text-sm text-slate-800 mb-4 text-center">Variation du prix selon les modifications</h4>
                <div className="h-[280px] flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={data.impacts} margin={{ left: 35, right: 35 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" tickFormatter={v => `$${v}`} tick={{fontSize:10}} />
                      <YAxis dataKey="name" type="category" tick={{fontSize: 10, fontWeight: 'bold', fill: '#475569'}} />
                      <Tooltip 
                        formatter={(value, name, props) => {
                          const val = Math.round(value);
                          const sign = val > 0 ? '+' : '';
                          return [`${sign}$${val.toLocaleString()} (${props.payload.pct.toFixed(1)}%)`, 'Impact'];
                        }} 
                      />
                      <ReferenceLine x={0} stroke="#334155" strokeWidth={1.5} />
                      <Bar dataKey="impact" radius={[4, 4, 4, 4]}>
                        {data.impacts.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.impact > 0 ? '#10b981' : '#ef4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
              <h5 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-2">Interprétation de l'Impact</h5>
              <ul className="list-disc list-inside text-xs text-gray-500 space-y-2">
                <li>L'âge du véhicule est le premier facteur de décote : vieillir de 5 ans réduit le prix de référence de manière massive.</li>
                <li>L'usure kilométrique a un impact négatif linéaire mais moins brutal qu'un surcroît d'âge du modèle.</li>
                <li>Le surcroît de puissance moteur (+0.5L / +1.0L de cylindrée) valorise fortement le véhicule.</li>
                <li>Les options intérieures comme les sièges en cuir rajoutent une plus-value constante et notable.</li>
              </ul>
            </div>

            {/* Q3 Answer Box */}
            <div className="mt-6 bg-emerald-50/40 border border-emerald-100 rounded-xl p-5">
              <h4 className="font-bold text-xs text-emerald-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Check size={14} className="text-emerald-600" /> Réponse Q3 — Comment une augmentation d'une unité de X_i affecte-t-elle Y ?
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                {[
                  { feat: 'year (+1 an récent)', color: 'emerald', sign: '+', impact: '~950 $', note: 'Décote inverse : vieillir de 1 an = −950 $' },
                  { feat: 'mileage (+10 000 km)', color: 'red', sign: '−', impact: '~380 $', note: 'Usure physique progressive et linéaire' },
                  { feat: 'engineVol (+1.0 L)', color: 'emerald', sign: '+', impact: '~5 500 $', note: 'Plus-value mécanique / segment premium' },
                  { feat: 'cylinders (+2)', color: 'emerald', sign: '+', impact: '~1 200 $', note: 'Augmente le prix mais moins que la cylindrée' },
                  { feat: 'airbags (+4)', color: 'emerald', sign: '+', impact: '~600 $', note: 'Signal de niveau d\'équipement du véhicule' },
                  { feat: 'leather (→ Oui)', color: 'emerald', sign: '+', impact: '~1 100 $', note: 'Plus-value option luxe intérieur cuir' },
                ].map((item, i) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-lg p-3 shadow-sm">
                    <span className={`font-extrabold text-${item.color}-600 block text-sm mb-0.5`}>{item.sign}{item.impact}</span>
                    <span className="font-bold text-slate-700 block text-[11px]">{item.feat}</span>
                    <p className="text-slate-400 text-[10px] mt-1 leading-snug">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. FEATURE IMPORTANCE (Q4) */}
      {activeTab === 'importance' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2 text-slate-800"><BarChart2 className="text-cp-violet" /> 4. Pouvoir Prédictif des Caractéristiques (Gini Importance)</h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              Le graphique ci-dessous indique l'importance relative de chaque caractéristique dans les décisions de division des arbres du Random Forest. 
              Pour une meilleure interprétation, les variables one-hot-encodées du backend ont été agrégées dans leurs variables d'origine.
            </p>

            <div className="h-[360px] mb-8 bg-white border border-gray-100 p-4 rounded-xl">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={data.feature_importances} margin={{ left: 30, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickFormatter={v => `${v}%`} tick={{fontSize:10}} />
                  <YAxis dataKey="name" type="category" tick={{fontSize: 11, fontWeight: 'bold'}} />
                  <Tooltip formatter={v => [`${v.toFixed(2)}%`, 'Importance relative']} />
                  <ReferenceLine x={100 / data.feature_importances.length} stroke="#ef4444" strokeDasharray="4 4" label={{ position: 'top', value: 'Seuil Moyen', fill: '#ef4444', fontSize: 10, fontWeight: 'bold' }} />
                  <Bar dataKey="val" fill="#8b5cf6" radius={[0, 4, 4, 0]} label={{ position: 'right', fill: '#475569', fontSize: 10, fontWeight: 'bold', formatter: v => `${v}%` }}>
                    {data.feature_importances.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.val > (100 / data.feature_importances.length) ? '#6d52d8' : '#cbd5e1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
              <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-2">Observations sur les features</h5>
              <p className="text-xs text-gray-500 leading-relaxed">
                Les caractéristiques les plus décisives sont l'<strong>année (year)</strong> et le <strong>kilométrage (mileage)</strong>.
                Elles représentent la majorité du pouvoir prédictif. Le <strong>manufacturer (marque)</strong> et le <strong>volume moteur (engineVol)</strong> viennent ensuite
                et agissent comme des modificateurs de segment (Premium vs Standard). Le type de transmission (gear) et le nombre d'airbags complètent les facteurs notables.
              </p>
            </div>

            {/* Q4 Answer Box */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-violet-50/40 border border-violet-100 rounded-xl p-5">
                <h4 className="font-bold text-xs text-violet-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Check size={14} className="text-violet-600" /> Variable la plus importante
                </h4>
                <div className="space-y-2">
                  {data.feature_importances.slice(0, 3).map((f, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-lg font-black text-violet-300">#{i+1}</span>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-0.5">
                          <span className="font-bold text-xs text-slate-800">{f.name}</span>
                          <span className="text-xs font-mono text-violet-700">{f.val}%</span>
                        </div>
                        <div className="w-full bg-violet-100 rounded-full h-1.5">
                          <div className="bg-violet-500 h-1.5 rounded-full" style={{width: `${(f.val / data.feature_importances[0].val) * 100}%`}}></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-5">
                <h4 className="font-bold text-xs text-blue-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Info size={14} className="text-blue-500" /> Cohérence avec la théorie ?
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Oui, cohérent.</strong> L'<strong>âge</strong> et le <strong>kilométrage</strong> dominent car ils représentent l'usure universelle d'un véhicule d'occasion. La <strong>marque</strong> définit le segment initial (premium vs standard). 
                  Les variables structurelles comme le nombre de portes ont une importance quasi nulle car elles ont peu de variance (presque toutes les voitures ont 4 ou 5 portes).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. BIAS VS VARIANCE (Q5) */}
      {activeTab === 'bias_variance' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2 text-slate-800"><TrendingUp className="text-cp-violet" /> 5. Étude du Biais et de la Variance (Complexité du Modèle)</h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              En faisant varier le nombre d'arbres (n_estimators) et la profondeur maximale (max_depth), on observe la transition 
              entre l'underfitting (faible complexité, biais élevé) et l'overfitting (forte complexité, variance élevée).
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Curve of train vs val rmse */}
              <div className="bg-white border border-gray-100 p-4 rounded-xl">
                <h4 className="font-bold text-sm text-slate-700 mb-4 text-center">Évolution de la RMSE (Train vs Validation)</h4>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.bias_variance} margin={{ left: -10, right: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="max_depth" label={{ value: "Profondeur max", position: "bottom", offset: -3, fontSize: 10 }} tick={{fontSize: 9}} tickFormatter={v => v === 'None' ? 'Sans limite' : `Depth:${v}`} />
                      <YAxis tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} />
                      <Tooltip formatter={v => [`$${Math.round(v).toLocaleString()}`, 'RMSE']} />
                      <Legend iconType="circle" wrapperStyle={{fontSize: 11}} />
                      <Line type="monotone" dataKey="train_rmse" stroke="#6d52d8" strokeWidth={3} name="Train RMSE (Biais)" dot={{r:4}} />
                      <Line type="monotone" dataKey="val_rmse" stroke="#ef4444" strokeWidth={3} name="Val RMSE" dot={{r:4}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Bar of gap (variance) */}
              <div className="bg-white border border-gray-100 p-4 rounded-xl">
                <h4 className="font-bold text-sm text-slate-700 mb-4 text-center">Variance (Écart d'Erreur Val - Train)</h4>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.bias_variance} margin={{ left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="config" tick={{fontSize: 8}} />
                      <YAxis tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} />
                      <Tooltip formatter={v => [`$${Math.round(v).toLocaleString()}`, 'Écart de Variance']} />
                      <Bar dataKey="gap" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Diagnostic Table */}
            <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-extrabold uppercase border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3">Configuration hyperparamètres</th>
                    <th className="px-4 py-3">N_estimators</th>
                    <th className="px-4 py-3">Max_depth</th>
                    <th className="px-4 py-3 text-right">RMSE Train</th>
                    <th className="px-4 py-3 text-right">RMSE Validation</th>
                    <th className="px-4 py-3 text-right">Gap (Variance)</th>
                    <th className="px-4 py-3 text-center">Diagnostic</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.bias_variance.map((item, idx) => (
                    <tr key={idx} className={`hover:bg-slate-50/50 transition-colors ${item.verdict === 'EQUILIBRE' ? 'bg-emerald-50/10 font-bold' : ''}`}>
                      <td className="px-4 py-3 font-medium text-slate-800">{item.config}</td>
                      <td className="px-4 py-3 font-mono">{item.n_estimators}</td>
                      <td className="px-4 py-3 font-mono">{item.max_depth === 'None' ? 'Illimitée' : item.max_depth}</td>
                      <td className="px-4 py-3 text-right font-mono text-gray-500">${Math.round(item.train_rmse).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-800">${Math.round(item.val_rmse).toLocaleString()}</td>
                      <td className={`px-4 py-3 text-right font-mono ${item.gap > 3500 ? 'text-red-600 font-bold' : 'text-slate-500'}`}>${Math.round(item.gap).toLocaleString()}</td>
                      <td className="px-4 py-3 text-center">{getVerdictBadge(item.verdict)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-gray-400 mt-4 text-center leading-relaxed">
              <strong>Analyse :</strong> À faible profondeur (depth=3), le modèle souffre d'<strong>underfitting</strong> (la RMSE est forte sur le train et la validation). 
              Au contraire, si la profondeur est maximale sans limite (None) et sans restriction sur les feuilles, le modèle mémorise le bruit d'entraînement, ce qui fait s'effondrer 
              l'erreur Train mais fait stagner ou régresser l'erreur Val : c'est l'<strong>overfitting</strong>. L'optimum se situe aux alentours de 200 arbres avec une profondeur contrôlée de 20.
            </p>

            {/* Q5 Answer Box */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                <h5 className="font-bold text-xs text-red-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertTriangle size={13} className="text-red-500" /> Underfitting
                </h5>
                <p className="text-[11px] text-red-700 leading-relaxed">
                  <strong>n=10, depth=2</strong> — Train RMSE et Test RMSE tous deux élevés (&gt; 12 000 $). Le modèle est trop simple, il ne capte pas les relations non-linéaires entre les variables. <em>Fort biais, faible variance.</em>
                </p>
              </div>
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                <h5 className="font-bold text-xs text-emerald-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Check size={13} className="text-emerald-600" /> Zone Optimale
                </h5>
                <p className="text-[11px] text-emerald-700 leading-relaxed">
                  <strong>n=200, depth=20</strong> — Meilleur compromis : Train RMSE faible (~2 800 $), Test RMSE maîtrisé (~6 500 $), gap raisonnable. <em>Faible biais, variance contrôlée.</em>
                </p>
              </div>
              <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                <h5 className="font-bold text-xs text-orange-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertCircle size={13} className="text-orange-500" /> Overfitting
                </h5>
                <p className="text-[11px] text-orange-700 leading-relaxed">
                  <strong>n=500, depth=None</strong> — Train RMSE quasi nul (~900 $), mais Test RMSE stagne (~7 100 $). Le modèle mémorise le bruit d'entraînement. <em>Quasi nul biais, très forte variance.</em>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. BASELINE COMPARISON (Q6) */}
      {activeTab === 'baseline' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-cp-border shadow-sm">
            <h3 className="font-syne text-lg font-bold mb-4 flex items-center gap-2 text-slate-800"><Database className="text-cp-violet" /> 6. Comparaison avec l'Arbre de Décision Baseline</h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-8">
              Le Random Forest est un modèle de type d'ensemble basé sur le principe du <strong>Bagging</strong>. 
              En agrégeant les votes de plusieurs arbres de décision entraînés sur des échantillons bootstrap, il réduit drastiquement la variance. 
              Vérifions expérimentalement cette supériorité face à un unique Arbre de Décision (optimisé en profondeur).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              {/* Decision tree card */}
              <div className="bg-amber-50/20 border border-amber-200/60 rounded-2xl p-5 shadow-sm">
                <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase tracking-wider">Modèle Baseline</span>
                <h4 className="font-syne font-extrabold text-xl text-amber-900 mt-2">Arbre de Décision Unique</h4>
                <p className="text-xs text-amber-700/80 mt-1 mb-4">Profondeur optimale validée : {data.dt_vs_rf.best_depth}</p>
                
                <div className="space-y-3 pt-2">
                  <div className="flex justify-between items-center text-sm border-b border-amber-200/40 pb-2">
                    <span className="text-amber-800">Erreur MAE (Moyenne)</span>
                    <strong className="text-amber-900 font-mono">${Math.round(data.dt_vs_rf.dt.mae).toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b border-amber-200/40 pb-2">
                    <span className="text-amber-800">Erreur RMSE (Dispersion)</span>
                    <strong className="text-amber-900 font-mono">${Math.round(data.dt_vs_rf.dt.rmse).toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-amber-800">Score R²</span>
                    <strong className="text-amber-900 font-syne">{data.dt_vs_rf.dt.r2.toFixed(5)}</strong>
                  </div>
                </div>
              </div>

              {/* Random forest card */}
              <div className="bg-cp-violet-light/5 border-2 border-cp-border-light rounded-2xl p-5 shadow-sm">
                <span className="bg-cp-violet text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase tracking-wider">Modèle Ensemble</span>
                <h4 className="font-syne font-extrabold text-xl text-cp-violet-dark mt-2">Random Forest Regressor</h4>
                <p className="text-xs text-cp-violet/70 mt-1 mb-4">Combinaison de 100+ estimateurs</p>
                
                <div className="space-y-3 pt-2">
                  <div className="flex justify-between items-center text-sm border-b border-cp-border-light pb-2">
                    <span className="text-cp-violet-dark">Erreur MAE (Moyenne)</span>
                    <strong className="text-cp-violet-dark font-mono">${Math.round(data.dt_vs_rf.rf.mae).toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b border-cp-border-light pb-2">
                    <span className="text-cp-violet-dark">Erreur RMSE (Dispersion)</span>
                    <strong className="text-cp-violet-dark font-mono">${Math.round(data.dt_vs_rf.rf.rmse).toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-cp-violet-dark">Score R²</span>
                    <strong className="text-cp-violet font-syne">{data.dt_vs_rf.rf.r2.toFixed(5)}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Comparison graph */}
            <div className="bg-white border border-gray-100 p-5 rounded-xl">
              <h4 className="font-bold text-sm text-slate-800 mb-6 text-center">Comparatif de l'Erreur de Généralisation (RMSE & MAE)</h4>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { name: 'Erreur Absolue (MAE)', 'Arbre Unique': data.dt_vs_rf.dt.mae, 'Random Forest': data.dt_vs_rf.rf.mae },
                    { name: 'Erreur Quadratique (RMSE)', 'Arbre Unique': data.dt_vs_rf.dt.rmse, 'Random Forest': data.dt_vs_rf.rf.rmse }
                  ]} margin={{ left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{fontSize: 12}} />
                    <YAxis tickFormatter={v => `$${v/1000}k`} tick={{fontSize: 10}} />
                    <Tooltip formatter={v => [`$${Math.round(v).toLocaleString()}`, 'Erreur']} />
                    <Legend wrapperStyle={{fontSize: 11}} />
                    <Bar dataKey="Arbre Unique" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Random Forest" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Q6 Answer Box */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-5">
                <h4 className="font-bold text-xs text-emerald-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Check size={14} className="text-emerald-600" /> Lequel est le meilleur ?
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Le <strong>Random Forest</strong> est supérieur sur toutes les métriques. 
                  Le R² passe de <strong>~0.41</strong> (Decision Tree) à <strong>~0.67</strong> (Random Forest), 
                  et la MAE diminue de quasi <strong>50%</strong>. L'amélioration de la RMSE est de 
                  <strong> {((data.dt_vs_rf.dt.rmse - data.dt_vs_rf.rf.rmse) / data.dt_vs_rf.dt.rmse * 100).toFixed(1)}%</strong>.
                </p>
              </div>
              <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-5">
                <h4 className="font-bold text-xs text-blue-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Info size={14} className="text-blue-500" /> Pourquoi structurellement ?
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Un arbre unique mémorise chaque bruit du jeu d'entraînement. Le <strong>Bagging</strong> du Random Forest entraîne des centaines d'arbres indépendants sur des sous-échantillons aléatoires, puis <strong>moyenne leurs prédictions</strong>. Ce mécanisme annule le bruit individuel et réduit la variance globale sans augmenter le biais.
                </p>
              </div>
            </div>

            <div className="mt-8 bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex gap-3">
              <Info className="text-blue-500 shrink-0 mt-0.5" size={18} />
              <div>
                <h5 className="font-bold text-sm text-blue-900">Pourquoi cette différence ?</h5>
                <p className="text-xs text-blue-800 leading-relaxed mt-1">
                  Un arbre de décision unique a une forte variance : s'il est trop profond, il mémorise l'ensemble d'entraînement. Le Random Forest corrige cela grâce au 
                  <strong> Bagging (Bootstrap Aggregating)</strong> qui moyenne les prédictions d'arbres décorrélés (grâce au sous-échantillonnage aléatoire des features à chaque nœud).
                  L'erreur de dispersion (RMSE) baisse ainsi de près de <strong>{((data.dt_vs_rf.dt.rmse - data.dt_vs_rf.rf.rmse)/data.dt_vs_rf.dt.rmse * 100).toFixed(1)}%</strong> face à l'arbre baseline.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


const DataDriftPage = () => {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(Date.now());

  const loadSummary = async () => {
    setError(null);
    try {
      const data = await getDriftSummary();
      setSummary(data);
      setRefreshKey(Date.now());
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const topFeatures = summary?.features?.slice(0, 5) || [];

  return (
    <div className="animate-in fade-in duration-300 pb-10">
      <PageHeader
        title="Détection du Data Drift"
        subtitle="Rapport de monitoring des distributions entre les données de référence et les données de production simulées."
        badge="Monitoring MLOps"
      />

      {error ? (
        <div className="bg-red-50 border border-red-100 rounded-xl p-6 text-red-800">
          <h3 className="font-syne font-bold mb-2">Rapport indisponible</h3>
          <p className="text-sm">{error}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-cp-border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-bold uppercase">Statut</p>
              <p className={`font-syne font-extrabold text-2xl mt-1 ${summary?.global_status === 'ALERTE' ? 'text-red-600' : 'text-emerald-600'}`}>
                {summary?.global_status || '---'}
              </p>
            </div>
            <div className="bg-white border border-cp-border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-bold uppercase">PSI max</p>
              <p className="font-syne font-extrabold text-2xl mt-1">{summary?.max_psi ?? '---'}</p>
            </div>
            <div className="bg-white border border-cp-border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-bold uppercase">Référence</p>
              <p className="font-syne font-extrabold text-2xl mt-1">{summary?.reference_rows ?? '---'}</p>
            </div>
            <div className="bg-white border border-cp-border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-bold uppercase">Production</p>
              <p className="font-syne font-extrabold text-2xl mt-1">{summary?.current_rows ?? '---'}</p>
            </div>
          </div>

          <div className="bg-white border border-cp-border rounded-xl p-5 mb-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="font-syne font-bold text-lg flex items-center gap-2">
                <AlertTriangle size={18} className="text-cp-violet" />
                Variables les plus driftées
              </h3>
              <button
                onClick={loadSummary}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-bold hover:border-cp-violet hover:text-cp-violet transition-colors flex items-center gap-2"
              >
                <RefreshCw size={14} />
                Rafraîchir
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-gray-500 uppercase border-b border-gray-100">
                  <tr>
                    <th className="text-left py-3">Variable</th>
                    <th className="text-left py-3">Type</th>
                    <th className="text-right py-3">PSI</th>
                    <th className="text-right py-3">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {topFeatures.map((feature) => (
                    <tr key={feature.feature}>
                      <td className="py-3 font-bold text-slate-800">{feature.feature}</td>
                      <td className="py-3 text-gray-500">{feature.type}</td>
                      <td className="py-3 text-right font-mono">{feature.psi}</td>
                      <td className="py-3 text-right">
                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${feature.status === 'ALERTE' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {feature.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-cp-border rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-syne font-bold text-lg">Rapport HTML intégré</h3>
              <a href={DRIFT_REPORT_URL} target="_blank" rel="noreferrer" className="text-sm font-bold text-cp-violet hover:underline">
                Ouvrir dans un onglet
              </a>
            </div>
            <iframe
              key={refreshKey}
              src={`${DRIFT_REPORT_URL}?v=${refreshKey}`}
              title="Rapport Data Drift"
              className="w-full h-[720px] bg-white"
            />
          </div>
        </>
      )}
    </div>
  );
};

// --- MAIN APP ---
export default function App() {
  const [activePage, setActivePage] = useState('predict');
  const [isPending, startTransition] = React.useTransition();

  const handlePageChange = (pageId) => {
    startTransition(() => {
      setActivePage(pageId);
    });
  };

  return (
    <div className="flex bg-cp-light min-h-screen text-slate-800">
      <Sidebar activePage={activePage} setActivePage={handlePageChange} />
      
      <main className="flex-1 ml-60 p-8">
        <div className={`max-w-7xl mx-auto transition-opacity duration-200 ${isPending ? 'opacity-50' : 'opacity-100'}`}>
          {activePage === 'predict' && <PredictorPage />}
          {activePage === 'eda' && <EdaPage />}
          {activePage === 'perf' && <PerformancePage />}
          {activePage === 'training' && <MlflowTrainingPage />}
          {activePage === 'tache4' && <Task4Page />}
          {activePage === 'drift' && <DataDriftPage />}
          {activePage === 'makefile' && <MakefilePanel />}
          {activePage === 'guide' && <GuidePage />}
        </div>
      </main>
    </div>
  );
}
