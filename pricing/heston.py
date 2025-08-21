import math
import numpy as np
from typing import Optional


def heston_monte_carlo_price(
    S0: float,
    K: float,
    T: float,
    r: float,
    kappa: float,
    theta: float,
    xi: float,
    rho: float,
    v0: float,
    option_type: str = "call",
    num_paths: int = 20000,
    num_steps: int = 400,
    seed: Optional[int] = 7,
) -> float:
    """
    Monte Carlo pricing of European options under the Heston stochastic volatility model
    using full truncation Euler scheme to ensure non-negative variance.

    Parameters follow common Heston notation.
    """
    if T <= 0:
        intrinsic = max(0.0, S0 - K) if option_type == "call" else max(0.0, K - S0)
        return float(intrinsic)

    if seed is not None:
        np.random.seed(seed)

    dt = T / num_steps
    sqrt_dt = math.sqrt(dt)

    # Correlated Brownian motions
    z2 = np.random.standard_normal(size=(num_steps, num_paths))
    z1_indep = np.random.standard_normal(size=(num_steps, num_paths))
    z1 = rho * z2 + math.sqrt(1.0 - rho * rho) * z1_indep

    S = np.full(shape=(num_paths,), fill_value=S0, dtype=float)
    v = np.full(shape=(num_paths,), fill_value=max(v0, 0.0), dtype=float)

    for t in range(num_steps):
        v = v + kappa * (theta - np.maximum(v, 0.0)) * dt + xi * np.sqrt(np.maximum(v, 0.0)) * sqrt_dt * z2[t]
        v = np.maximum(v, 0.0)
        S = S * np.exp((r - 0.5 * v) * dt + np.sqrt(v) * sqrt_dt * z1[t])

    if option_type == "call":
        payoffs = np.maximum(S - K, 0.0)
    elif option_type == "put":
        payoffs = np.maximum(K - S, 0.0)
    else:
        raise ValueError("option_type must be 'call' or 'put'")

    price = math.exp(-r * T) * float(np.mean(payoffs))
    return price


