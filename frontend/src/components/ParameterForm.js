import React, { useState, useEffect } from 'react';

const ParameterForm = ({ model, parameters, onParameterChange, loading }) => {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    // Initialize form with default values based on model
    const defaults = getDefaultValues(model.id);
    setFormData(defaults);
    onParameterChange(defaults);
  }, [model]);

  const getDefaultValues = (modelId) => {
    switch (modelId) {
      case 'black-scholes':
        return { S: "100", K: "100", T: "1", r: "0.05", sigma: "0.2" };
      case 'capm':
        return { risk_free_rate: "0.02", beta: "1.2", market_return: "0.08", asset_ticker: "AAPL", market_ticker: "^GSPC", history_years: 3, backtest: false, ai_summary: false };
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
        // Handle specific non-slider fields
        if (param === 'asset_ticker' || param === 'market_ticker') {
          return (
            <input
              type="text"
              value={value}
              onChange={(e) => handleInputChange(param, e.target.value)}
              placeholder={param}
            />
          );
        }

        if (param === 'backtest' || param === 'ai_summary') {
          return (
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  checked={!!value}
                  onChange={(e) => handleInputChange(param, e.target.checked)}
                />
                <span style={{ fontSize: '0.9rem' }}>{getParameterLabel(param)}</span>
              </label>
            </div>
          );
        }

        // Use slider for numeric parameters
        const sliderConfig = getSliderConfig(param);
        return (
          <div>
            <label>{getParameterLabel(param)}: {value}</label>
            <input
              type="range"
              min={sliderConfig.min}
              max={sliderConfig.max}
              step={sliderConfig.step}
              value={value}
              onChange={(e) => handleInputChange(param, e.target.value)}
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
  asset_ticker: 'Asset Ticker',
  market_ticker: 'Market Ticker',
  history_years: 'History (years)',
  backtest: 'Run Backtest',
  ai_summary: 'Generate AI Summary',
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
  history_years: { min: 1, max: 10, step: 1 },
  backtest: { min: 0, max: 1, step: 1 },
  ai_summary: { min: 0, max: 1, step: 1 },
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
