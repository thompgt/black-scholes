import math
from scipy.stats import norm

def black_scholes(S, K, T, r, sigma, option_type="call"):
    """
    Calculate Black-Scholes option price.
    ...existing code...
    """
    d1 = (math.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    if option_type == "call":
        price = S * norm.cdf(d1) - K * math.exp(-r * T) * norm.cdf(d2)
    elif option_type == "put":
        price = K * math.exp(-r * T) * norm.cdf(-d2) - S * norm.cdf(-d1)
    else:
        raise ValueError("option_type must be 'call' or 'put'")
    return price


def black_scholes_greeks(S, K, T, r, sigma, option_type="call"):
    """
    Calculate Black-Scholes Greeks: Delta, Gamma, Vega, Theta, Rho.
    Returns a dictionary of Greeks for call or put option.
    """
    d1 = (math.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    nd1 = norm.pdf(d1)
    sqrtT = math.sqrt(T)
    greeks = {}
    if option_type == "call":
        greeks["delta"] = norm.cdf(d1)
        greeks["gamma"] = nd1 / (S * sigma * sqrtT)
        greeks["vega"] = S * nd1 * sqrtT / 100
        greeks["theta"] = (-S * nd1 * sigma / (2 * sqrtT) - r * K * math.exp(-r * T) * norm.cdf(d2)) / 365
        greeks["rho"] = K * T * math.exp(-r * T) * norm.cdf(d2) / 100
    elif option_type == "put":
        greeks["delta"] = norm.cdf(d1) - 1
        greeks["gamma"] = nd1 / (S * sigma * sqrtT)
        greeks["vega"] = S * nd1 * sqrtT / 100
        greeks["theta"] = (-S * nd1 * sigma / (2 * sqrtT) + r * K * math.exp(-r * T) * norm.cdf(-d2)) / 365
        greeks["rho"] = -K * T * math.exp(-r * T) * norm.cdf(-d2) / 100
    else:
        raise ValueError("option_type must be 'call' or 'put'")
    return greeks
