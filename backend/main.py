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
from capm import capm_expected_return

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

class CAPMRequest(BaseModel):
    risk_free_rate: float
    beta: float
    market_return: float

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
                "id": "capm",
                "name": "CAPM",
                "description": "Capital Asset Pricing Model for expected returns",
                "parameters": ["risk_free_rate", "beta", "market_return"]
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

@app.post("/price/capm", response_model=PricingResponse)
async def price_capm(request: CAPMRequest, background_tasks: BackgroundTasks):
    """Calculate expected return using CAPM"""
    
    # Check cache first
    model_id = "capm"
    parameters = request.dict()
    cached_result = get_cached_result(model_id, parameters)
    if cached_result:
        print("Cache hit for CAPM!")
        return cached_result
    
    print("Cache miss for CAPM, calculating...")
    
    try:
        expected_return = capm_expected_return(
            request.risk_free_rate, request.beta, request.market_return
        )
        
        # Generate visualization data - security market line
        betas = np.linspace(0, 2, 50)
        returns = [capm_expected_return(request.risk_free_rate, beta, request.market_return) 
                  for beta in betas]
        
        result = PricingResponse(
            price=expected_return,
            model="CAPM",
            parameters=request.dict(),
            visualization_data={
                "betas": betas.tolist(),
                "expected_returns": returns,
                "market_point": [1.0, request.market_return]
            }
        )
        
        # Cache the result in the background
        background_tasks.add_task(cache_result, model_id, parameters, result.dict())
        
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
