import React, { useState, useEffect } from 'react';
import Plot from 'react-plotly.js';

const ResultDisplay = ({ result, loading }) => {
  const [isFromCache, setIsFromCache] = useState(false);
  
  useEffect(() => {
    // Reset the cache indicator when result changes
    setIsFromCache(false);
    
    // Determine if this result is from cache (by adding a small delay)
    // This is a simple way to indicate when results appear instantly
    if (result && !loading) {
      const timer = setTimeout(() => {
        setIsFromCache(true);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [result, loading]);

  if (loading) {
    return <div className="result-display"><p>Calculating...</p></div>;
  }

  if (!result) {
    return <div className="result-display"><p>No results to display. Please select a model and enter parameters.</p></div>;
  }
  const renderVisualization = () => {
    if (!result.visualization_data) return null;

    const { model } = result;
    const data = result.visualization_data;

    switch (model) {
      case 'Black-Scholes':
        // Debug: Log the data to see what we're receiving
        console.log('Black-Scholes visualization data:', data);
        
        // Check if we have the basic data
        if (!data || !data.spot_prices || !data.call_prices || !data.put_prices) {
          return <div>Loading basic visualization data...</div>;
        }
        
        // For now, let's render without the profit lines if they're missing
        const hasAdvancedData = data.call_profits && data.put_profits && data.call_payoffs && data.put_payoffs;
        
        return (
          <div className="visualization">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <h3>Call Option</h3>
                <Plot
                  data={[
                    {
                      x: data.spot_prices,
                      y: data.call_prices,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Call Price',
                      line: { color: '#667eea', width: 3 }
                    },
                    ...(hasAdvancedData ? [
                      {
                        x: data.spot_prices,
                        y: data.call_payoffs,
                        type: 'scatter',
                        mode: 'lines',
                        name: 'Call Payoff',
                        line: { color: '#28a745', dash: 'dot', width: 2 }
                      },
                      {
                        x: data.spot_prices,
                        y: data.call_profits,
                        type: 'scatter',
                        mode: 'lines',
                        name: 'Call Profit/Loss',
                        line: { color: '#ffc107', dash: 'dash', width: 2 }
                      }
                    ] : []),
                    ...(data.strike_price ? [{
                      x: [data.strike_price, data.strike_price],
                      y: hasAdvancedData ? 
                        [Math.min(...data.call_profits, ...data.call_prices) - 1, Math.max(...data.call_prices, ...data.call_payoffs) + 1] :
                        [0, Math.max(...data.call_prices) * 1.1],
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Strike Price',
                      line: { color: '#6c757d', dash: 'dashdot', width: 1 }
                    }] : [])
                  ]}
                  layout={{
                    xaxis: { title: 'Spot Price' },
                    yaxis: { title: 'Value' },
                    height: 400,
                    margin: { l: 50, r: 50, t: 30, b: 50 },
                    showlegend: true,
                    legend: { x: 0, y: 1 }
                  }}
                  config={{ displayModeBar: false }}
                />
              </div>
              
              <div>
                <h3>Put Option</h3>
                <Plot
                  data={[
                    {
                      x: data.spot_prices,
                      y: data.put_prices,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Put Price',
                      line: { color: '#dc3545', width: 3 }
                    },
                    ...(hasAdvancedData ? [
                      {
                        x: data.spot_prices,
                        y: data.put_payoffs,
                        type: 'scatter',
                        mode: 'lines',
                        name: 'Put Payoff',
                        line: { color: '#28a745', dash: 'dot', width: 2 }
                      },
                      {
                        x: data.spot_prices,
                        y: data.put_profits,
                        type: 'scatter',
                        mode: 'lines',
                        name: 'Put Profit/Loss',
                        line: { color: '#ffc107', dash: 'dash', width: 2 }
                      }
                    ] : []),
                    ...(data.strike_price ? [{
                      x: [data.strike_price, data.strike_price],
                      y: hasAdvancedData ? 
                        [Math.min(...data.put_profits, ...data.put_prices) - 1, Math.max(...data.put_prices, ...data.put_payoffs) + 1] :
                        [0, Math.max(...data.put_prices) * 1.1],
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Strike Price',
                      line: { color: '#6c757d', dash: 'dashdot', width: 1 }
                    }] : [])
                  ]}
                  layout={{
                    xaxis: { title: 'Spot Price' },
                    yaxis: { title: 'Value' },
                    height: 400,
                    margin: { l: 50, r: 50, t: 30, b: 50 },
                    showlegend: true,
                    legend: { x: 0, y: 1 }
                  }}
                  config={{ displayModeBar: false }}
                />
              </div>
            </div>
            
            <div style={{ marginTop: '20px' }}>
              <h4>Greeks</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px' }}>
                {data.greeks && data.greeks.call && Object.entries(data.greeks.call).map(([greek, value]) => (
                  <div key={`call-${greek}`} style={{ textAlign: 'center', padding: '10px', background: '#f8f9fa', borderRadius: '5px' }}>
                    <div style={{ fontWeight: 'bold', color: '#667eea' }}>Call {greek.toUpperCase()}</div>
                    <div>{value.toFixed(4)}</div>
                  </div>
                ))}
                {data.greeks && data.greeks.put && Object.entries(data.greeks.put).map(([greek, value]) => (
                  <div key={`put-${greek}`} style={{ textAlign: 'center', padding: '10px', background: '#f8f9fa', borderRadius: '5px' }}>
                    <div style={{ fontWeight: 'bold', color: '#dc3545' }}>Put {greek.toUpperCase()}</div>
                    <div>{value.toFixed(4)}</div>
                  </div>
                ))}
              </div>
            </div>
            
            {!hasAdvancedData && (
              <div style={{ marginTop: '20px', padding: '10px', background: '#fff3cd', borderRadius: '5px', color: '#856404' }}>
                Note: Profit/Loss and Payoff lines are not available. Check browser console for data details.
              </div>
            )}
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
                },
                // NASDAQ / DOW points if provided
                ...(data.index_points ? Object.entries(data.index_points).map(([name, p]) => ({
                  x: [p.beta],
                  y: [p.return],
                  type: 'scatter',
                  mode: 'markers+text',
                  name,
                  text: [name],
                  textposition: 'top center',
                  marker: { size: 10, color: name === 'DOW' ? '#ff7f0e' : undefined }
                })) : [])
              ]}
              layout={{
                title: 'Capital Asset Pricing Model',
                xaxis: { title: 'Beta' },
                yaxis: { title: 'Expected Return' },
                height: 400,
                margin: { l: 50, r: 50, t: 50, b: 50 }
              }}
            />

            {/* Backtest chart if available */}
            {data.backtest && (
              <div style={{ marginTop: '20px' }}>
                <h4>Historical Backtest (Cumulative Returns)</h4>
                <Plot
                  data={[
                    {
                      x: data.backtest.dates,
                      y: data.backtest.asset_cum,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Asset',
                      line: { color: '#667eea' }
                    },
                    {
                      x: data.backtest.dates,
                      y: data.backtest.market_cum,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Market',
                      line: { color: '#adb5bd' }
                    }
                  ]}
                  layout={{
                    xaxis: { title: 'Date' },
                    yaxis: { title: 'Cumulative Return' },
                    height: 360,
                    margin: { l: 50, r: 50, t: 30, b: 50 }
                  }}
                />

                <div style={{ marginTop: '10px', padding: '10px', background: '#f8f9fa', borderRadius: 6 }}>
                  <strong>Realized Beta:</strong> {data.backtest.realized_beta?.toFixed(4)}
                </div>
              </div>
            )}

            {/* AI-generated summary if present */}
            {data.ai_summary && (
              <div style={{ marginTop: '18px', padding: '12px', background: '#eef2ff', borderRadius: 6 }}>
                <strong>AI Summary:</strong>
                <p style={{ margin: '8px 0 0 0' }}>{data.ai_summary}</p>
              </div>
            )}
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
      <h2>Calculation Results {isFromCache && <span style={{ fontSize: '0.8rem', color: '#2196F3', marginLeft: '8px' }}>(cached)</span>}</h2>
      
      {result.model === 'CAPM' ? (
        <div className="price-display">
          <h3>Expected Return</h3>
          <p className="price-value">{result.price.toFixed(4)}</p>
        </div>
      ) : result.model === 'Black-Scholes' ? (
        <div className="price-display">
          <h3>Call Price</h3>
          <p className="price-value">{result.call_price.toFixed(4)}</p>
          <h3>Put Price</h3>
          <p className="price-value">{result.put_price.toFixed(4)}</p>
        </div>
      ) : (
        <div className="price-display">
          <h3>Calculated Price</h3>
          <p className="price-value">{result.price.toFixed(4)}</p>
        </div>
      )}

      {renderVisualization()}

  </div>

);
};export default ResultDisplay;