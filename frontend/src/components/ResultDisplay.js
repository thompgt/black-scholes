import React from 'react';
import Plot from 'react-plotly.js';

const ResultDisplay = ({ result }) => {
  const renderVisualization = () => {
    if (!result.visualization_data) return null;

    const { model } = result;
    const data = result.visualization_data;

    switch (model) {
      case 'Black-Scholes':
        return (
          <div className="visualization">
            <h3>Option Price vs Spot Price</h3>
            <Plot
              data={[
                {
                  x: data.spot_prices,
                  y: data.option_prices,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Option Price',
                  line: { color: '#667eea' }
                }
              ]}
              layout={{
                title: 'Black-Scholes Option Pricing',
                xaxis: { title: 'Spot Price' },
                yaxis: { title: 'Option Price' },
                height: 400,
                margin: { l: 50, r: 50, t: 50, b: 50 }
              }}
            />
            <div style={{ marginTop: '20px' }}>
              <h4>Greeks</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px' }}>
                {Object.entries(data.greeks).map(([greek, value]) => (
                  <div key={greek} style={{ textAlign: 'center', padding: '10px', background: '#f8f9fa', borderRadius: '5px' }}>
                    <div style={{ fontWeight: 'bold', color: '#667eea' }}>{greek.toUpperCase()}</div>
                    <div>{value.toFixed(4)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'Monte Carlo':
        return (
          <div className="visualization">
            <h3>Price Convergence</h3>
            <Plot
              data={[
                {
                  x: data.path_counts,
                  y: data.prices,
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Monte Carlo Price',
                  line: { color: '#667eea' },
                  marker: { size: 8 }
                }
              ]}
              layout={{
                title: 'Monte Carlo Price Convergence',
                xaxis: { title: 'Number of Paths', type: 'log' },
                yaxis: { title: 'Option Price' },
                height: 400,
                margin: { l: 50, r: 50, t: 50, b: 50 }
              }}
            />
          </div>
        );

      case 'CAPM':
        return (
          <div className="visualization">
            <h3>Security Market Line</h3>
            <Plot
              data={[
                {
                  x: data.betas,
                  y: data.expected_returns,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'SML',
                  line: { color: '#667eea' }
                },
                {
                  x: [data.market_point[0]],
                  y: [data.market_point[1]],
                  type: 'scatter',
                  mode: 'markers',
                  name: 'Market Portfolio',
                  marker: { size: 12, color: '#dc3545' }
                }
              ]}
              layout={{
                title: 'Capital Asset Pricing Model',
                xaxis: { title: 'Beta' },
                yaxis: { title: 'Expected Return' },
                height: 400,
                margin: { l: 50, r: 50, t: 50, b: 50 }
              }}
            />
          </div>
        );

      case 'DCF':
        return (
          <div className="visualization">
            <h3>Cash Flow Timeline</h3>
            <Plot
              data={[
                {
                  x: data.times,
                  y: data.cash_flows,
                  type: 'bar',
                  name: 'Cash Flows',
                  marker: { color: '#28a745' }
                },
                {
                  x: data.times,
                  y: data.discounted_cash_flows,
                  type: 'bar',
                  name: 'Discounted Cash Flows',
                  marker: { color: '#667eea' }
                }
              ]}
              layout={{
                title: 'Discounted Cash Flow Analysis',
                xaxis: { title: 'Time Period' },
                yaxis: { title: 'Cash Flow Amount' },
                barmode: 'group',
                height: 400,
                margin: { l: 50, r: 50, t: 50, b: 50 }
              }}
            />
          </div>
        );

      case 'Hull-White':
        return (
          <div className="visualization">
            <h3>Yield Curve</h3>
            <Plot
              data={[
                {
                  x: data.maturities,
                  y: data.yields,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Yield Curve',
                  line: { color: '#667eea' }
                }
              ]}
              layout={{
                title: 'Hull-White Yield Curve',
                xaxis: { title: 'Maturity (years)' },
                yaxis: { title: 'Yield (%)', tickformat: ',.2%' },
                height: 400,
                margin: { l: 50, r: 50, t: 50, b: 50 }
              }}
            />
          </div>
        );

      case 'Heston':
        return (
          <div className="visualization">
            <h3>Option Prices vs Strike</h3>
            <Plot
              data={[
                {
                  x: data.strikes,
                  y: data.prices,
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Heston Prices',
                  line: { color: '#667eea' },
                  marker: { size: 8 }
                }
              ]}
              layout={{
                title: 'Heston Model Option Pricing',
                xaxis: { title: 'Strike Price' },
                yaxis: { title: 'Option Price' },
                height: 400,
                margin: { l: 50, r: 50, t: 50, b: 50 }
              }}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="result-display">
      <h2>Calculation Results</h2>
      
      {result.model === 'CAPM' ? (
        <div className="price-display">
          <h3>Expected Return</h3>
          <p className="price-value">{result.price.toFixed(4)}</p>
        </div>
      ) : (
        <div className="price-display">
          <h3>Calculated Price</h3>
          <p className="price-value">{result.price.toFixed(4)}</p>
        </div>
      )}

      <div className="parameters-display">
        <h3>Parameters Used</h3>
        <div className="parameter-list">
          {Object.entries(result.parameters).map(([key, value]) => (
            <div key={key} className="parameter-item">
              <span className="parameter-name">{key}:</span>
              <span className="parameter-value">
                {Array.isArray(value) ? `[${value.join(', ')}]` : value.toString()}
              </span>
            </div>
          ))}
          ))}

        </div>

      </div>

    {renderVisualization()}

  </div>

);
};

export default ResultDisplay;