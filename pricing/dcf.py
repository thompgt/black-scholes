from typing import Iterable, Sequence, Optional
import math


def npv(cash_flows: Iterable[float], discount_rate: float, times: Optional[Sequence[float]] = None) -> float:
	"""
	Compute Net Present Value given cash flows and a discount rate.

	If times is None, assumes equally spaced annual periods starting at t=1.
	"""
	cf_list = list(cash_flows)
	if times is None:
		times = [i + 1 for i in range(len(cf_list))]
	if len(times) != len(cf_list):
		raise ValueError("times and cash_flows must have the same length")

	discounted = [cf / math.pow(1.0 + discount_rate, t) for cf, t in zip(cf_list, times)]
	return float(sum(discounted))


def perpetuity_value(cash_flow_next_period: float, discount_rate: float, growth_rate: float = 0.0) -> float:
	"""
	Gordon growth formula for a perpetuity starting at t=1.
	"""
	if discount_rate <= growth_rate:
		raise ValueError("discount_rate must be greater than growth_rate for a growing perpetuity")
	return float(cash_flow_next_period / (discount_rate - growth_rate))


