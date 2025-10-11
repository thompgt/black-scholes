from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import numpy as np
import math

# Import pricing models
import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'pricing'))

from black_scholes import black_scholes
from greeks import black_scholes_greeks
from monte_carlo import monte_carlo_option_price
from capm import capm_expected_return
from dcf import npv, perpetuity_value
from hull_white import hull_white_zero_coupon_bond_price_mc
from heston import heston_monte_carlo_price

# Import database functions
from database import init_db, get_cached_result, cache_result, cleanup_old_cache_entries

import yfinance as yf

def get_risk_free_rate():
    """Fetch the current 10-year Treasury yield as risk-free rate"""
    try:
        treasury = yf.Ticker("^TNX")
        data = treasury.history(period="1d")
        if not data.empty:
            return data['Close'].iloc[-1] / 100  # Convert percentage to decimal
        else:
            return 0.05  # Fallback rate
    except Exception as e:
        print(f"Error fetching risk-free rate: {e}")
        return 0.05  # Fallback rate

app = FastAPI(title="Financial Pricing Models API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database
@app.on_event("startup")
async def startup_event():
    """Run database initialization and cache cleanup on startup"""
    init_db()
    cleanup_old_cache_entries()

# Pydantic models for request validation
class BlackScholesRequest(BaseModel):
    S: float
    K: float
    T: float
    r: float
    sigma: float

class MonteCarloRequest(BaseModel):
    S: float
    K: float
    T: float
    r: float
    sigma: float
    option_type: str = "call"
    num_paths: int = 10000
    seed: Optional[int] = 42

class CAPMRequest(BaseModel):
    risk_free_rate: float
    beta: float
    market_return: float
    # Optional fields for historical backtesting / tickers
    asset_ticker: Optional[str] = None  # e.g., 'AAPL'
    market_ticker: Optional[str] = '^GSPC'  # default to S&P 500
    history_years: Optional[int] = 3
    backtest: Optional[bool] = False
    ai_summary: Optional[bool] = False

class DCFRequest(BaseModel):
    cash_flows: List[float]
    discount_rate: float
    times: Optional[List[float]] = None

class HullWhiteRequest(BaseModel):
    face_value: float
    maturity: float
    r0: float
    mean_reversion_speed: float
    volatility: float
    long_term_mean: Optional[float] = None
    num_paths: int = 20000

class HestonRequest(BaseModel):
    S0: float
    K: float
    T: float
    r: float
    kappa: float
    theta: float
    xi: float
    rho: float
    v0: float
    option_type: str = "call"
    num_paths: int = 20000

class PricingResponse(BaseModel):
    price: Optional[float] = None # Single price to be used by CAPM
    call_price: Optional[float] = None
    put_price: Optional[float] = None
    model: str
    parameters: Dict[str, Any]
    visualization_data: Optional[Dict[str, Any]] = None

@app.get("/")
async def root():
    return {"message": "Financial Pricing Models API"}

@app.get("/risk-free-rate")
async def get_risk_free_rate_endpoint():
    """Get the current risk-free rate"""
    rate = get_risk_free_rate()
    return {"risk_free_rate": rate}

@app.get("/models")
async def get_models():
    """Get available pricing models"""
    return {
        "models": [
            {
                "id": "black-scholes",
                "name": "Black-Scholes",
                "description": "European option pricing with constant volatility",
                "parameters": ["S", "K", "T", "r", "sigma"]
            },
            {
                "id": "monte-carlo",
                "name": "Monte Carlo",
                "description": "Option pricing using Monte Carlo simulation",
                "parameters": ["S", "K", "T", "r", "sigma", "option_type", "num_paths"]
            },
            {
                "id": "capm",
                "name": "CAPM",
                "description": "Capital Asset Pricing Model for expected returns",
                "parameters": ["risk_free_rate", "beta", "market_return", "asset_ticker", "market_ticker", "history_years", "backtest", "ai_summary"]
            },
            {
                "id": "dcf",
                "name": "Discounted Cash Flow",
                "description": "Net Present Value calculation",
                "parameters": ["cash_flows", "discount_rate", "times"]
            },
            {
                "id": "hull-white",
                "name": "Hull-White",
                "description": "Interest rate model for bond pricing",
                "parameters": ["face_value", "maturity", "r0", "mean_reversion_speed", "volatility"]
            },
            {
                "id": "heston",
                "name": "Heston",
                "description": "Stochastic volatility model for option pricing",
                "parameters": ["S0", "K", "T", "r", "kappa", "theta", "xi", "rho", "v0", "option_type"]
            }
        ]
    }

@app.post("/price/black-scholes", response_model=PricingResponse)
async def price_black_scholes(request: BlackScholesRequest, background_tasks: BackgroundTasks):
    """Price options using Black-Scholes model"""
    
    # Check cache first
    model_id = "black-scholes"
    parameters = request.dict()
    cached_result = get_cached_result(model_id, parameters)
    if cached_result:
        print("Cache hit for Black-Scholes!")
        return cached_result
    
    print("Cache miss for Black-Scholes, calculating...")
    
    try:
        prices = black_scholes(
            request.S, request.K, request.T, request.r, 
            request.sigma
        )
        
        # Calculate Greeks for visualization
        greeks = black_scholes_greeks(
            request.S, request.K, request.T, request.r, 
            request.sigma
        )
        
        # Generate visualization data
        spot_prices = np.linspace(request.S * 0.5, request.S * 1.5, 100)
        call_prices = [black_scholes(s, request.K, request.T, request.r, request.sigma)['call'] 
                       for s in spot_prices]
        put_prices = [black_scholes(s, request.K, request.T, request.r, request.sigma)['put'] 
                      for s in spot_prices]
        # Payoff at expiration (intrinsic value)
        call_payoffs = [max(s - request.K, 0) for s in spot_prices]
        put_payoffs = [max(request.K - s, 0) for s in spot_prices]
        # Profit/Loss = Payoff - Premium paid
        call_profits = [max(s - request.K, 0) - prices['call'] for s in spot_prices]
        put_profits = [max(request.K - s, 0) - prices['put'] for s in spot_prices]
        
        result = PricingResponse(
            call_price=prices['call'],
            put_price=prices['put'],
            model="Black-Scholes",
            parameters=request.dict(),
            visualization_data={
                "spot_prices": spot_prices.tolist(),
                "call_prices": call_prices,
                "put_prices": put_prices,
                "call_payoffs": call_payoffs,
                "put_payoffs": put_payoffs,
                "call_profits": call_profits,
                "put_profits": put_profits,
                "strike_price": request.K,
                "greeks": greeks
            }
        )
        
        # Cache the result in the background to avoid delaying the response
        background_tasks.add_task(cache_result, model_id, parameters, result.dict())
        
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/price/monte-carlo", response_model=PricingResponse)
async def price_monte_carlo(request: MonteCarloRequest, background_tasks: BackgroundTasks):
    """Price options using Monte Carlo simulation"""
    
    # Check cache first
    model_id = "monte-carlo"
    parameters = request.dict()
    cached_result = get_cached_result(model_id, parameters)
    if cached_result:
        print("Cache hit for Monte Carlo!")
        return cached_result
    
    print("Cache miss for Monte Carlo, calculating...")
    
    try:
        price = monte_carlo_option_price(
            request.S, request.K, request.T, request.r, 
            request.sigma, request.option_type, request.num_paths, request.seed
        )
        
        # Generate visualization data - price convergence
        path_counts = [1000, 2000, 5000, 10000, 20000]
        prices = []
        for paths in path_counts:
            p = monte_carlo_option_price(
                request.S, request.K, request.T, request.r, 
                request.sigma, request.option_type, paths, request.seed
            )
            prices.append(p)
        
        result = PricingResponse(
            price=price,
            model="Monte Carlo",
            parameters=request.dict(),
            visualization_data={
                "path_counts": path_counts,
                "prices": prices
            }
        )
        
        # Cache the result in the background
        background_tasks.add_task(cache_result, model_id, parameters, result.dict())
        
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/price/capm", response_model=PricingResponse)
async def price_capm(request: CAPMRequest):
    """Calculate expected return using CAPM and optionally perform historical backtesting and AI summary."""
    try:
        expected_return = capm_expected_return(
            request.risk_free_rate, request.beta, request.market_return
        )

        # Generate visualization data - security market line
        betas = np.linspace(0, 2, 50)
        returns = [capm_expected_return(request.risk_free_rate, beta, request.market_return)
                  for beta in betas]

        vis = {
            "betas": betas.tolist(),
            "expected_returns": returns,
            "market_point": [1.0, request.market_return]
        }

        # Add NASDAQ and Dow Jones points (approximate betas relative to market = 1)
        # We'll set their betas to 1.0 and use their recent annual returns as coordinates
        try:
            indices = {
                'NASDAQ': '^IXIC',
                'DOW': '^DJI'
            }
            index_points = {}
            for name, ticker in indices.items():
                idx = yf.Ticker(ticker)
                hist = idx.history(period='1y')
                if not hist.empty:
                    # annual return approx from last year
                    start = hist['Close'].iloc[0]
                    end = hist['Close'].iloc[-1]
                    ann_return = (end / start - 1.0)
                else:
                    ann_return = request.market_return
                index_points[name] = {'beta': 1.0, 'return': ann_return}
            vis['index_points'] = index_points
        except Exception as _:
            # Non-critical
            vis['index_points'] = {}

        # Historical backtesting
        backtest_result = None
        if request.backtest and request.asset_ticker:
            try:
                years = max(1, int(request.history_years or 3))
                period = f"{years}y"
                asset = yf.Ticker(request.asset_ticker)
                market = yf.Ticker(request.market_ticker or '^GSPC')
                a_hist = asset.history(period=period)['Close']
                m_hist = market.history(period=period)['Close']

                # align by index (dates)
                df = None
                if not a_hist.empty and not m_hist.empty:
                    import pandas as pd
                    df = pd.DataFrame({'asset': a_hist, 'market': m_hist}).dropna()
                    # compute daily returns
                    df['asset_ret'] = df['asset'].pct_change()
                    df['market_ret'] = df['market'].pct_change()
                    df = df.dropna()

                    # realized beta via linear regression (asset_ret ~ market_ret)
                    X = df['market_ret'].values.reshape(-1, 1)
                    y = df['asset_ret'].values
                    # simple OLS
                    beta_hat = float(np.cov(df['asset_ret'], df['market_ret'])[0, 1] / np.var(df['market_ret']))

                    # cumulative returns for backtest visualization
                    df['asset_cum'] = (1 + df['asset_ret']).cumprod() - 1
                    df['market_cum'] = (1 + df['market_ret']).cumprod() - 1

                    backtest_result = {
                        'dates': df.index.strftime('%Y-%m-%d').tolist(),
                        'asset_cum': df['asset_cum'].tolist(),
                        'market_cum': df['market_cum'].tolist(),
                        'realized_beta': beta_hat
                    }
                    vis['backtest'] = backtest_result
            except Exception as e:
                # Non-fatal, include message in visualization_data
                vis['backtest_error'] = str(e)

        # Optional AI summary using Hugging Face with chain-of-thought prompting (if requested)
        ai_summary_text = None
        if request.ai_summary:
            try:
                # Prefer the Hugging Face Inference API if token and network available, else fall back to local transformers
                use_inference_api = False
                try:
                    from huggingface_hub import InferenceApi
                    use_inference_api = True
                except Exception:
                    use_inference_api = False

                # Model selection: environment variable HF_MODEL (default to a flan-style T5) - can be changed by user
                hf_model = os.environ.get("HF_MODEL", "google/flan-t5-large")

                # Build few-shot chain-of-thought examples
                examples = [
                    (1.2, 0.08, "The asset should slightly outperform because beta > 1 means higher sensitivity to market moves."),
                    (0.8, 0.06, "The asset should slightly underperform because beta < 1 means lower sensitivity to market moves."),
                    (1.0, 0.07, "The asset should move roughly in line with the market because beta = 1.")
                ]

                example_text = "\n\n".join([
                    (f"Input: Beta: {b}, Market Return: {r*100:.2f}%\n"
                     "Reasoning: Let's think step by step. Beta indicates sensitivity to market moves; compare beta to 1 to judge relative sensitivity.\n"
                     f"Conclusion: {s}\n"
                     "Answer: " + s)
                    for b, r, s in examples
                ])

                prompt = (
                    "Below are examples that show step-by-step reasoning (chain-of-thought) followed by a concise one-sentence answer.\n\n"
                    f"{example_text}\n\n"
                    f"Now for the query:\nBeta: {request.beta}, Market Return: {request.market_return*100:.2f}%\n"
                    "Reasoning: Let's think step by step.\nAnswer:"
                )

                if use_inference_api:
                    # Use hosted Inference API (token optional)
                    hf_token = os.environ.get("HF_API_TOKEN")
                    inference = InferenceApi(repo_id=hf_model, token=hf_token)
                    out = inference(prompt, params={"max_new_tokens": 200, "temperature": 0.0})
                    # Handle different response shapes
                    if isinstance(out, list) and out and isinstance(out[0], dict) and "generated_text" in out[0]:
                        ai_summary_text = out[0]["generated_text"].strip()
                    elif isinstance(out, dict) and "generated_text" in out:
                        ai_summary_text = out["generated_text"].strip()
                    else:
                        ai_summary_text = str(out).strip()
                else:
                    # Local transformers fallback (if installed)
                    from transformers import pipeline
                    gen = pipeline("text2text-generation", model=hf_model)
                    gen_out = gen(prompt, max_length=200, do_sample=False)
                    ai_summary_text = gen_out[0].get("generated_text", "").strip()

            except Exception:
                # If anything fails (missing libs, no token, OOM), provide a deterministic fallback
                ai_summary_text = (f"Given a beta of {request.beta} and a market return of {request.market_return*100:.2f}% , "
                                   "the asset is expected to move in the same direction as the market; "
                                   "a beta > 1 implies higher sensitivity (amplified moves) relative to the market.")

        payload = PricingResponse(
            price=expected_return,
            model="CAPM",
            parameters=request.dict(),
            visualization_data=vis
        )

        # attach summary if available
        if ai_summary_text:
            payload.visualization_data = payload.visualization_data or {}
            payload.visualization_data['ai_summary'] = ai_summary_text

        return payload
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/price/dcf", response_model=PricingResponse)
async def price_dcf(request: DCFRequest):
    """Calculate NPV using DCF model"""
    try:
        npv_value = npv(request.cash_flows, request.discount_rate, request.times)
        
        # Generate visualization data - cash flow timeline
        if request.times is None:
            times = list(range(1, len(request.cash_flows) + 1))
        else:
            times = request.times
            
        discounted_cfs = [cf / math.pow(1 + request.discount_rate, t) 
                         for cf, t in zip(request.cash_flows, times)]
        
        return PricingResponse(
            price=npv_value,
            model="DCF",
            parameters=request.dict(),
            visualization_data={
                "times": times,
                "cash_flows": request.cash_flows,
                "discounted_cash_flows": discounted_cfs
            }
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/price/hull-white", response_model=PricingResponse)
async def price_hull_white(request: HullWhiteRequest):
    """Price bonds using Hull-White model"""
    try:
        price = hull_white_zero_coupon_bond_price_mc(
            request.face_value, request.maturity, request.r0,
            request.mean_reversion_speed, request.volatility,
            request.long_term_mean, request.num_paths
        )
        
        # Generate visualization data - yield curve sensitivity
        maturities = np.linspace(0.1, request.maturity * 2, 20)
        prices = []
        for mat in maturities:
            p = hull_white_zero_coupon_bond_price_mc(
                request.face_value, mat, request.r0,
                request.mean_reversion_speed, request.volatility,
                request.long_term_mean, 5000  # Fewer paths for speed
            )
            prices.append(p)
        
        yields = [-math.log(p / request.face_value) / mat for p, mat in zip(prices, maturities)]
        
        return PricingResponse(
            price=price,
            model="Hull-White",
            parameters=request.dict(),
            visualization_data={
                "maturities": maturities.tolist(),
                "prices": prices,
                "yields": yields
            }
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/price/heston", response_model=PricingResponse)
async def price_heston(request: HestonRequest):
    """Price options using Heston model"""
    try:
        price = heston_monte_carlo_price(
            request.S0, request.K, request.T, request.r,
            request.kappa, request.theta, request.xi,
            request.rho, request.v0, request.option_type,
            request.num_paths
        )
        
        # Generate visualization data - volatility surface approximation
        strikes = np.linspace(request.K * 0.8, request.K * 1.2, 10)
        prices = []
        for strike in strikes:
            p = heston_monte_carlo_price(
                request.S0, strike, request.T, request.r,
                request.kappa, request.theta, request.xi,
                request.rho, request.v0, request.option_type,
                5000  # Fewer paths for speed
            )
            prices.append(p)
        
        return PricingResponse(
            price=price,
            model="Heston",
            parameters=request.dict(),
            visualization_data={
                "strikes": strikes.tolist(),
                "prices": prices
            }
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
