import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, RefreshCw, Terminal, AlertCircle, CheckCircle, Copy, Trash2 } from 'lucide-react';
import { getMakefileCommands, executeMakefileCommand } from './services/api';

export const MakefilePanel = () => {
  const [commands, setCommands] = useState({});
  const [executing, setExecuting] = useState(null);
  const [logs, setLogs] = useState({});
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const logsEndRef = useRef(null);

  useEffect(() => {
    fetchCommands();
  }, []);

  useEffect(() => {
    // Auto-scroll to bottom of logs
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs, executing]);

  const fetchCommands = async () => {
    try {
      setLoading(true);
      const data = await getMakefileCommands();
      setCommands(data.commands);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const executeCommand = async (command) => {
    setExecuting(command);
    setLogs(prev => ({
      ...prev,
      [command]: `\n▶ Exécution de: make ${command}\n${'─'.repeat(50)}\n`
    }));
    
    try {
      const result = await executeMakefileCommand(command);
      
      setResults(prev => ({
        ...prev,
        [command]: result
      }));

      setLogs(prev => ({
        ...prev,
        [command]: (prev[command] || '') + (result.stdout || '') + (result.stderr || '')
      }));

      if (result.exit_code !== 0) {
        setLogs(prev => ({
          ...prev,
          [command]: (prev[command] || '') + `\n❌ Erreur (code: ${result.exit_code})`
        }));
      } else {
        setLogs(prev => ({
          ...prev,
          [command]: (prev[command] || '') + `\n✅ Succès!`
        }));
      }
    } catch (err) {
      setLogs(prev => ({
        ...prev,
        [command]: (prev[command] || '') + `\n❌ Erreur: ${err.message}`
      }));
    } finally {
      setExecuting(null);
    }
  };

  const clearLogs = (command) => {
    setLogs(prev => ({
      ...prev,
      [command]: ''
    }));
    setResults(prev => ({
      ...prev,
      [command]: null
    }));
  };

  const copyLogsToClipboard = (command) => {
    const text = logs[command] || '';
    navigator.clipboard.writeText(text);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin mb-4">
            <RefreshCw size={32} className="text-cp-violet" />
          </div>
          <p className="text-cp-muted">Chargement des commandes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cp-light p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Terminal size={32} className="text-cp-violet" />
            <h1 className="text-4xl font-syne font-bold text-cp-dark">Makefile Manager</h1>
          </div>
          <p className="text-cp-muted text-lg">Exécutez les commandes du Makefile depuis l'interface web</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="text-red-500 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold text-red-800">Erreur</h3>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Commands Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.entries(commands).map(([cmd, description]) => {
            const isExecuting = executing === cmd;
            const result = results[cmd];
            const cmdLogs = logs[cmd] || '';
            const isSuccess = result?.success;

            return (
              <div
                key={cmd}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
              >
                {/* Command Header */}
                <div className="bg-gradient-to-r from-cp-violet to-cp-violet-light p-4 text-white">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-syne font-bold text-lg">make {cmd}</h3>
                      <p className="text-sm opacity-90 mt-1">{description}</p>
                    </div>
                    {result && (
                      <div className="flex-shrink-0">
                        {isSuccess ? (
                          <CheckCircle size={24} className="text-green-400" />
                        ) : (
                          <AlertCircle size={24} className="text-red-400" />
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Command Button */}
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                  <button
                    onClick={() => executeCommand(cmd)}
                    disabled={isExecuting}
                    className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${
                      isExecuting
                        ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                        : 'bg-cp-violet text-white hover:bg-cp-violet-dark active:scale-95'
                    }`}
                  >
                    {isExecuting ? (
                      <>
                        <RefreshCw size={18} className="animate-spin" />
                        En cours...
                      </>
                    ) : (
                      <>
                        <Play size={18} />
                        Exécuter
                      </>
                    )}
                  </button>
                </div>

                {/* Logs Output */}
                {cmdLogs && (
                  <div className="flex flex-col">
                    <div className="bg-cp-dark text-white p-4 font-mono text-sm overflow-x-auto max-h-64 overflow-y-auto">
                      <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed">
                        {cmdLogs}
                      </pre>
                      <div ref={logsEndRef} />
                    </div>

                    {/* Log Actions */}
                    <div className="p-3 border-t border-gray-200 bg-gray-50 flex gap-2 justify-end">
                      <button
                        onClick={() => copyLogsToClipboard(cmd)}
                        className="flex items-center gap-1 px-3 py-1 text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg transition-colors"
                        title="Copier les logs"
                      >
                        <Copy size={16} />
                        Copier
                      </button>
                      <button
                        onClick={() => clearLogs(cmd)}
                        className="flex items-center gap-1 px-3 py-1 text-sm bg-gray-300 text-gray-700 hover:bg-gray-400 rounded-lg transition-colors"
                        title="Effacer les logs"
                      >
                        <Trash2 size={16} />
                        Effacer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Info Box */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-2">ℹ️ Information</h3>
          <ul className="text-blue-800 space-y-1 text-sm">
            <li>• <strong>setup:</strong> Installez les dépendances avant la première utilisation</li>
            <li>• <strong>train:</strong> Entraîne tous les modèles ML</li>
            <li>• <strong>pipeline:</strong> Lance la formation complète + tests</li>
            <li>• Les commandes longues peuvent prendre plusieurs minutes</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default MakefilePanel;
