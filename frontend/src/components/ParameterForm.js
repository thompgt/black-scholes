import React, { useState, useEffect } from 'react';

const ParameterForm = ({ model, parameters, onParameterChange, loading }) => {
  const [formData, setFormData] = useState({});
  const [riskFreeRate, setRiskFreeRate] = useState(null);

  useEffect(() => {
    // Initialize form with default values based on model
    const defaults = getDefaultValues(model.id);
    setFormData(defaults);
    onParameterChange(defaults);

    // Fetch risk-free rate if model uses 'r' or 'risk_free_rate' parameter
    if (model.parameters && (model.parameters.includes('r') || model.parameters.includes('risk_free_rate'))) {
      fetchRiskFreeRate();
    }
  }, [model]);

  const fetchRiskFreeRate = async () => {
    try {
      const response = await fetch('http://localhost:8000/risk-free-rate');
      const data = await response.json();
      setRiskFreeRate(data.risk_free_rate);
      // Update form data with fetched rate
      setFormData(prev => {
        const newData = { ...prev };
        if (model.id === 'capm') {
          newData.risk_free_rate = data.risk_free_rate.toFixed(4);
        } else if (model.parameters && model.parameters.includes('r')) {
          newData.r = data.risk_free_rate.toFixed(4);
        }
        onParameterChange(newData);
        return newData;
      });
    } catch (error) {
      console.error('Error fetching risk-free rate:', error);
      // Set fallback
      setFormData(prev => {
        const newData = { ...prev };
        if (model.id === 'capm') {
          newData.risk_free_rate = "0.05";
        } else if (model.parameters && model.parameters.includes('r')) {
          newData.r = "0.05";
        }
        onParameterChange(newData);
        return newData;
      });
    }
  };

  const getDefaultValues = (modelId) => {
    switch (modelId) {
      case 'black-scholes':
        return { S: "100", K: "100", T: "1", r: "", sigma: "0.2" };
      case 'monte-carlo':
        return { S: "100", K: "100", T: "1", r: "", sigma: "0.2", option_type: "call", num_paths: "10000" };
      case 'capm':
        return { risk_free_rate: "", beta: "1.2", market_return: "0.08" };
      case 'heston':
        return { S0: "100", K: "100", T: "1", r: "", kappa: "2", theta: "0.04", xi: "0.3", rho: "-0.7", v0: "0.04", option_type: "call", num_paths: "20000" };
      default:
        return {};
    }
  };

  const handleInputChange = (field, value) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);
    onParameterChange(newData);
  };

  const handleCashFlowChange = (index, value) => {
    const newCashFlows = [...(formData.cash_flows || [])];
    newCashFlows[index] = value;
    handleInputChange('cash_flows', newCashFlows);
  };

  const addCashFlow = () => {
    const newCashFlows = [...(formData.cash_flows || []), "0"];
    handleInputChange('cash_flows', newCashFlows);
  };

  const removeCashFlow = (index) => {
    const newCashFlows = formData.cash_flows.filter((_, i) => i !== index);
    handleInputChange('cash_flows', newCashFlows);
  };

  const renderParameterField = (param) => {
    const value = formData[param] || '';

    switch (param) {
      case 'cash_flows':
        return (
          <div>
            {(formData.cash_flows || []).map((cf, index) => (
              <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '5px' }}>
                <input
                  type="number"
                  value={cf}
                  onChange={(e) => handleCashFlowChange(index, e.target.value)}
                  placeholder={`Cash flow ${index + 1}`}
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  onClick={() => removeCashFlow(index)}
                  style={{ padding: '5px 10px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '3px' }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addCashFlow}
              style={{ padding: '5px 10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '3px', marginTop: '5px' }}
            >
              Add Cash Flow
            </button>
          </div>
        );

      default:
        const isRiskFree = param === 'r' || param === 'risk_free_rate';
        const helpText = getParameterHelpText(param);
        return (
          <div>
            <input
              type="number"
              step="0.0001"
              value={value}
              onChange={(e) => handleInputChange(param, e.target.value)}
              placeholder={isRiskFree && value === "" ? "Fetching risk-free rate..." : `Enter ${param}`}
            />
            {helpText && (
              <small style={{ 
                color: '#666', 
                fontSize: '0.8em', 
                marginTop: '2px', 
                display: 'block',
                backgroundColor: 'transparent'
              }}>
                {helpText}
              </small>
            )}
        // Use slider for numeric parameters
        const sliderConfig = getSliderConfig(param);
        return (
          <div>
            <label>{getParameterLabel(param)}: {value}</label>
            <input
              onChange={(e) => handleInputChange(param, parseFloat(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        );
    }
  };

  const getParameterLabel = (param) => {
    const labels = {
      S: 'Spot Price',
      K: 'Strike Price',
      T: 'Time to Maturity (years)',
      r: 'Risk-free Rate',
      sigma: 'Volatility',
      num_paths: 'Number of Paths',
      risk_free_rate: 'Risk-free Rate',
      beta: 'Beta',
      market_return: 'Market Return',
      cash_flows: 'Cash Flows',
      discount_rate: 'Discount Rate',
      face_value: 'Face Value',
      maturity: 'Maturity (years)',
      r0: 'Initial Rate',
      mean_reversion_speed: 'Mean Reversion Speed',
      volatility: 'Volatility',
      S0: 'Initial Spot Price',
      kappa: 'Kappa (mean reversion)',
      theta: 'Theta (long-term variance)',
      xi: 'Xi (vol of vol)',
      rho: 'Rho (correlation)',
      v0: 'Initial Variance'
    };
    return labels[param] || param;
  };

  const getParameterHelpText = (param) => {
    const helpTexts = {
      r: 'Fetched live from 10-year US Treasury yield (^TNX)',
      risk_free_rate: 'Fetched live from 10-year US Treasury yield (^TNX)'
    };
    return helpTexts[param] || '';
    
  const getSliderConfig = (param) => {
    const configs = {
      S: { min: 0, max: 200, step: 1 },
      K: { min: 0, max: 200, step: 1 },
      T: { min: 0.01, max: 5, step: 0.01 },
      r: { min: 0, max: 0.1, step: 0.001 },
      sigma: { min: 0.01, max: 1, step: 0.01 },
      num_paths: { min: 100, max: 10000, step: 100 },
      risk_free_rate: { min: 0, max: 0.1, step: 0.001 },
      beta: { min: 0, max: 2, step: 0.01 },
      market_return: { min: 0, max: 0.2, step: 0.001 },
      discount_rate: { min: 0, max: 0.1, step: 0.001 },
      face_value: { min: 0, max: 1000, step: 1 },
      maturity: { min: 0.01, max: 30, step: 0.01 },
      r0: { min: 0, max: 0.1, step: 0.001 },
      mean_reversion_speed: { min: 0, max: 1, step: 0.01 },
      volatility: { min: 0.01, max: 1, step: 0.01 },
      S0: { min: 0, max: 200, step: 1 },
      kappa: { min: 0, max: 1, step: 0.01 },
      theta: { min: 0, max: 1, step: 0.01 },
      xi: { min: 0, max: 1, step: 0.01 },
      rho: { min: -1, max: 1, step: 0.01 },
      v0: { min: 0, max: 1, step: 0.01 }
    };
    return configs[param] || { min: 0, max: 100, step: 1 };
  };

  return (
    <div className="parameter-form">
      <h2>{model.name} Parameters</h2>
      {(model.parameters || []).map((param) => (
        <div key={param} className="form-group">
          <label>{getParameterLabel(param)}</label>
          {renderParameterField(param)}
        </div>
      ))}
    </div>
  );
};

export default ParameterForm;
