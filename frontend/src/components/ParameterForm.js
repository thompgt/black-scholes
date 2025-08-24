import React, { useState, useEffect } from 'react';

const ParameterForm = ({ model, parameters, onParameterChange, onCalculate, loading }) => {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    // Initialize form with default values based on model
    const defaults = getDefaultValues(model.id);
    setFormData(defaults);
    onParameterChange(defaults);
  }, [model]);

  const getDefaultValues = (modelId) => {
    switch (modelId) {
      case 'black_scholes':
        return { S: 100, K: 100, T: 1, r: 0.05, sigma: 0.2, option_type: 'call' };
      case 'monte_carlo':
        return { S: 100, K: 100, T: 1, r: 0.05, sigma: 0.2, option_type: 'call', num_paths: 10000 };
      case 'capm':
        return { risk_free_rate: 0.02, beta: 1.2, market_return: 0.08 };
      case 'dcf':
        return { cash_flows: [100, 110, 120], discount_rate: 0.1 };
      case 'hull_white':
        return { face_value: 1000, maturity: 5, r0: 0.03, mean_reversion_speed: 0.1, volatility: 0.02 };
      case 'heston':
        return { 
          S0: 100, K: 100, T: 1, r: 0.05, kappa: 2, theta: 0.04, 
          xi: 0.3, rho: -0.7, v0: 0.04, option_type: 'call' 
        };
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
    newCashFlows[index] = parseFloat(value) || 0;
    handleInputChange('cash_flows', newCashFlows);
  };

  const addCashFlow = () => {
    const newCashFlows = [...(formData.cash_flows || []), 0];
    handleInputChange('cash_flows', newCashFlows);
  };

  const removeCashFlow = (index) => {
    const newCashFlows = formData.cash_flows.filter((_, i) => i !== index);
    handleInputChange('cash_flows', newCashFlows);
  };

  const renderParameterField = (param) => {
    const value = formData[param] || '';

    switch (param) {
      case 'option_type':
        return (
          <select
            value={value}
            onChange={(e) => handleInputChange(param, e.target.value)}
          >
            <option value="call">Call</option>
            <option value="put">Put</option>
          </select>
        );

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
        return (
          <input
            type="number"
            step="any"
            value={value}
            onChange={(e) => handleInputChange(param, parseFloat(e.target.value) || 0)}
            placeholder={`Enter ${param}`}
          />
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
      option_type: 'Option Type',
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

  return (
    <div className="parameter-form">
      <h2>{model.name} Parameters</h2>
      {model.parameters.map((param) => (
        <div key={param} className="form-group">
          <label>{getParameterLabel(param)}</label>
          {renderParameterField(param)}
        </div>
      ))}
      <button
        className="calculate-btn"
        onClick={onCalculate}
        disabled={loading}
      >
        {loading ? 'Calculating...' : 'Calculate Price'}
      </button>
    </div>
  );
};

export default ParameterForm;
