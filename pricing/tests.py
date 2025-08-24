import math
import unittest

from black_scholes import black_scholes
from monte_carlo import monte_carlo_option_price
from capm import capm_expected_return, capm_cost_of_equity
from dcf import npv, perpetuity_value
from hull_white import hull_white_zero_coupon_bond_price_mc
from heston import heston_monte_carlo_price


class TestPricingModels(unittest.TestCase):
	def test_black_scholes_known_value(self):
		# Example: S=100, K=100, T=1, r=5%, sigma=20% call ~ 10.4506
		price = black_scholes(100.0, 100.0, 1.0, 0.05, 0.2, option_type="call")
		self.assertAlmostEqual(price, 10.4506, places=3)

	def test_monte_carlo_converges_to_bs(self):
		bs = black_scholes(100.0, 100.0, 1.0, 0.01, 0.2, option_type="call")
		mc = monte_carlo_option_price(100.0, 100.0, 1.0, 0.01, 0.2, option_type="call", num_paths=20000, seed=1)
		self.assertAlmostEqual(mc, bs, delta=0.5)

	def test_capm(self):
		rf = 0.02
		beta = 1.2
		rm = 0.08
		exp_ret = capm_expected_return(rf, beta, rm)
		self.assertAlmostEqual(exp_ret, 0.02 + 1.2 * (0.08 - 0.02))
		self.assertEqual(exp_ret, capm_cost_of_equity(rf, beta, rm))

	def test_dcf_npv(self):
		cfs = [100, 100, 110]
		dr = 0.1
		res = npv(cfs, dr)
		expected = sum(cf / math.pow(1 + dr, i + 1) for i, cf in enumerate(cfs))
		self.assertAlmostEqual(res, expected, places=8)

	def test_perpetuity_value(self):
		pv = perpetuity_value(5.0, 0.10, 0.02)
		self.assertAlmostEqual(pv, 5.0 / (0.10 - 0.02))

	def test_hull_white_bond_monotonic(self):
		# With zero volatility, price should equal exp(-r0*T) * FV under flat curve
		face = 100.0
		T = 2.0
		r0 = 0.03
		price_zero_vol = hull_white_zero_coupon_bond_price_mc(
			face, T, r0, mean_reversion_speed=0.1, volatility=0.0, long_term_mean=r0, num_paths=5000, num_steps=200, seed=2
		)
		expected = face * math.exp(-r0 * T)
		self.assertAlmostEqual(price_zero_vol, expected, delta=0.5)

	def test_heston_reduces_toward_bs_for_small_vol_of_vol(self):
		# When xi -> 0 and v0=theta=sigma^2, Heston tends to Black-Scholes
		S = 100.0
		K = 100.0
		T = 1.0
		r = 0.01
		sigma = 0.2
		bs = black_scholes(S, K, T, r, sigma, option_type="call")
		hest = heston_monte_carlo_price(
			S, K, T, r,
			kappa=2.0,
			theta=sigma * sigma,
			xi=1e-6,
			rho=0.0,
			v0=sigma * sigma,
			option_type="call",
			num_paths=20000,
			num_steps=300,
			seed=3,
		)
		self.assertAlmostEqual(hest, bs, delta=0.8)


if __name__ == "__main__":
	unittest.main()


