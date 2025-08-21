def capm_expected_return(risk_free_rate: float, beta: float, market_return: float) -> float:
	"""
	Compute expected return using the CAPM: E[R_i] = r_f + beta * (E[R_m] - r_f)
	"""
	return float(risk_free_rate + beta * (market_return - risk_free_rate))


def capm_cost_of_equity(risk_free_rate: float, beta: float, market_return: float) -> float:
	"""
	Alias for capm_expected_return for clarity in valuation contexts.
	"""
	return capm_expected_return(risk_free_rate, beta, market_return)


