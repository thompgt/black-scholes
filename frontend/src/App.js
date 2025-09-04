import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import ModelSelector from './components/ModelSelector';
import ParameterForm from './components/ParameterForm';
import ResultDisplay from './components/ResultDisplay';

function App() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [parameters, setParameters] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      const response = await axios.get('/models');
  // Only keep CAPM and Black-Scholes
  const filtered = response.data.models.filter(m => ['capm', 'black-scholes'].includes(m.id));
  setModels(filtered);
    } catch (err) {
      setError('Failed to fetch models');
      console.error(err);
    }
  };

  const handleModelSelect = (model) => {
    setSelectedModel(model);
    setParameters({});
    setResult(null);
    setError(null);
  };

  const handleParameterChange = (newParameters) => {
    setParameters(newParameters);
  };

  const handleCalculate = async () => {
    if (!selectedModel || Object.keys(parameters).length === 0) {
      setError('Please select a model and enter parameters');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const endpoint = `/price/${selectedModel.id}`;
      const response = await axios.post(endpoint, parameters);
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Calculation failed');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      {/* Floating Header with Model Selection */}
      <div className="floating-header">
        <div className="floating-header-content">
          <h2>Financial Pricing Models</h2>
          <div className="floating-model-selector">
            {models.map((model) => (
              <button
                key={model.id}
                className={`floating-model-button ${selectedModel?.id === model.id ? 'active' : ''}`}
                onClick={() => handleModelSelect(model)}
              >
                {model.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="App-main">
        <div className="container">
          <div className="content-wrapper">
            {selectedModel && (
              <div className="model-content">
                <ParameterForm
                  model={selectedModel}
                  parameters={parameters}
                  onParameterChange={handleParameterChange}
                  onCalculate={handleCalculate}
                  loading={loading}
                />
              </div>
            )}

            <div className="results-section">
              {error && (
                <div className="error-message">
                  <h3>Error</h3>
                  <p>{error}</p>
                </div>
              )}

              {result && (
                <ResultDisplay result={result} />
              )}

              {!result && !error && selectedModel && (
                <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                  <h3>Enter parameters and click Calculate to see results</h3>
                </div>
              )}

              {!selectedModel && (
                <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                  <h3>Select a model from the top to get started</h3>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
