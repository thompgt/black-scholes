import math
import numpy as np
from typing import Optional


def monte_carlo_option_price(
    S: float,
    K: float,
    T: float,
    r: float,
    sigma: float,
    option_type: str = "call",
    num_paths: int = 10000,
    seed: Optional[int] = 42,
    antithetic: bool = True,
) -> float:
    """
    Price a European call/put using Monte Carlo under GBM with risk-neutral drift.

    Parameters
    ----------
    S : float
        Spot price.
    K : float
        Strike price.
    T : float
        Time to maturity in years.
    r : float
        Risk-free rate (continuously compounded).
    sigma : float
        Volatility of returns.
    option_type : str
        "call" or "put".
    num_paths : int
        Number of Monte Carlo paths (effective paths may double with antithetic).
    seed : int | None
        Random seed for reproducibility. If None, do not set seed.
    antithetic : bool
        Use antithetic variates variance reduction.

    Returns
    -------
    float
        Discounted Monte Carlo estimate of the option price.
    """
    if T <= 0:
        intrinsic = max(0.0, S - K) if option_type == "call" else max(0.0, K - S)
        return float(intrinsic)

    if sigma == 0:
        # Deterministic forward under risk-neutral measure
        forward_ST = S * math.exp(r * T)
        payoff = max(0.0, forward_ST - K) if option_type == "call" else max(0.0, K - forward_ST)
        return float(math.exp(-r * T) * payoff)

    if seed is not None:
        np.random.seed(seed)

    sqrtT = math.sqrt(T)
    mu = (r - 0.5 * sigma * sigma) * T
    if antithetic:
        n = num_paths // 2
        z = np.random.standard_normal(size=n)
        z = np.concatenate([z, -z], axis=0)
    else:
        n = num_paths
        z = np.random.standard_normal(size=n)

    ST = S * np.exp(mu + sigma * sqrtT * z)
    if option_type == "call":
        payoffs = np.maximum(ST - K, 0.0)
    elif option_type == "put":
        payoffs = np.maximum(K - ST, 0.0)
    else:
        raise ValueError("option_type must be 'call' or 'put'")

    price = math.exp(-r * T) * float(np.mean(payoffs))
    return price


