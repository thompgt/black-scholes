import React, { useState, useEffect } from 'react';
import axios from 'axios';
import debounce from 'lodash/debounce';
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
    setLoading(true);
    setError(null);
    try {
      const endpoint = `http://localhost:8000/price/${selectedModel.id}`;
      const response = await axios.post(endpoint, params);
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Calculation failed');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, 500);

  const handleCalculate = async () => {
    if (!selectedModel || Object.keys(parameters).length === 0) {
      setError('Please select a model and enter parameters');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const endpoint = `http://localhost:8000/price/${selectedModel.id}`;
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
      <header className="App-header">
        <h1>Financial Pricing Models</h1>
  <p>Select CAPM or Black-Scholes model and enter parameters to calculate</p>
      </header>

      <main className="App-main">
        <div className="container">
          <div className="sidebar">
            <ModelSelector 
              models={models} 
              selectedModel={selectedModel}
              onModelSelect={handleModelSelect}
            />
            
            {selectedModel && (
              <ParameterForm
                model={selectedModel}
                parameters={parameters}
                onParameterChange={handleParameterChange}
                loading={loading}
              />
            )}
          </div>

          <div className="main-content">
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
                <h3>Select a model from the sidebar to get started</h3>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
