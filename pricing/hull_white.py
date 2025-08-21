import math
import numpy as np
from typing import Optional


def hull_white_zero_coupon_bond_price_mc(face_value, maturity, r0, mean_reversion_speed, volatility, long_term_mean = None, num_paths= 20000, num_steps= 360, seed= 123,):
    
    """
	Monte Carlo price of a zero-coupon bond under Hull-White (Ornstein-Uhlenbeck short rate).

	Short-rate dynamic (discretized):
		r_{t+dt} = r_t * exp(-a dt) + theta * (1 - exp(-a dt)) + sigma * sqrt((1 - exp(-2 a dt)) / (2 a)) * Z

	Assumes flat long-term mean if not provided. With volatility=0, price collapses to exp(-r0 * T) * face_value.
	"""
    if maturity <= 0:
        return float(face_value)

    if long_term_mean is None:
        long_term_mean = r0

    if seed is not None:
        np.random.seed(seed)

    dt = maturity / num_steps
    exp_neg_a_dt = math.exp(-mean_reversion_speed * dt)
    sigma_term = (
        volatility * math.sqrt((1.0 - math.exp(-2.0 * mean_reversion_speed * dt)) / (2.0 * mean_reversion_speed))
        if mean_reversion_speed > 0 and volatility > 0
        else 0.0
    )

    r = np.full(shape=(num_paths,), fill_value=r0, dtype=float)
    accum_integral = np.zeros(shape=(num_paths,), dtype=float)

    for _ in range(num_steps):
        z = np.random.standard_normal(size=num_paths)
        r = r * exp_neg_a_dt + long_term_mean * (1.0 - exp_neg_a_dt) + sigma_term * z
        accum_integral += r * dt

    discount_factors = np.exp(-accum_integral)
    price = face_value * float(np.mean(discount_factors))
    return price


