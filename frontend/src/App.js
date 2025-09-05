import React, { useState, useEffect } from 'react';
import axios from 'axios';
import debounce from 'lodash/debounce';
import './App.css';
import ModelSelector from './components/ModelSelector';
import ParameterForm from './components/ParameterForm';
import ResultDisplay from './components/ResultDisplay';
import { generateCacheKey, getCachedResult, cacheResult, cleanupCache } from './utils/cacheUtils';

function App() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [parameters, setParameters] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchModels();
    
    // Clean up old cache entries on startup
    cleanupCache();
  }, []);

  const fetchModels = async () => {
    try {
      const response = await axios.get('http://localhost:8000/models');
      // Only keep CAPM and Black-Scholes
      const filtered = response.data.models.filter(m => ['capm', 'black-scholes'].includes(m.id));
      setModels(filtered);
    } catch (err) {
      setError('Failed to fetch models');
      console.error(err);
    }
  };  const handleModelSelect = (model) => {
    setSelectedModel(model);
    setParameters({});
    setResult(null);
    setError(null);
  };

  const handleParameterChange = (newParameters) => {
    setParameters(newParameters);
    if (selectedModel) {
      debouncedCalculate(newParameters);
    }
  };

  const debouncedCalculate = debounce(async (params) => {
    if (!selectedModel) return;
    
    // Generate a cache key for frontend tracking
    const cacheKey = generateCacheKey(selectedModel.id, params);
    
    // Check local cache first for immediate response
    const cachedResult = getCachedResult(selectedModel.id, params);
    if (cachedResult) {
      console.log('Cache hit in frontend!');
      // Use cached data immediately
      setResult(cachedResult);
      
      // We'll still make the API call in the background to ensure data freshness
      // but the user sees results immediately
      try {
        const endpoint = `http://localhost:8000/price/${selectedModel.id}`;
        const response = await axios.post(endpoint, params);
        // Only update if the result has changed (to avoid UI flicker)
        if (JSON.stringify(response.data) !== JSON.stringify(cachedResult)) {
          setResult(response.data);
          cacheResult(selectedModel.id, params, response.data);
        }
      } catch (err) {
        // Silent error - we already showed the cached result
        console.warn('Background refresh failed:', err);
      }
    } else {
      // No cache hit, do a normal API call
      setLoading(true);
      setError(null);
      try {
        const endpoint = `http://localhost:8000/price/${selectedModel.id}`;
        const response = await axios.post(endpoint, params);
        setResult(response.data);
        // Cache the result for future use
        cacheResult(selectedModel.id, params, response.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Calculation failed');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  }, 500);

  const handleCalculate = async () => {
    if (!selectedModel || Object.keys(parameters).length === 0) {
      setError('Please select a model and enter parameters');
      return;
    }

    // Use the same logic as debouncedCalculate
    debouncedCalculate(parameters);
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
          <ResultDisplay result={result} loading={loading} />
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
