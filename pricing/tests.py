import math
import unittest

from black_scholes import black_scholes
from capm import capm_expected_return, capm_cost_of_equity


class TestPricingModels(unittest.TestCase):
	def test_black_scholes_known_value(self):
		# Example: S=100, K=100, T=1, r=5%, sigma=20% call ~ 10.4506
		price = black_scholes(100.0, 100.0, 1.0, 0.05, 0.2, option_type="call")
		self.assertAlmostEqual(price['call'], 10.4506, places=3)

	def test_capm(self):
		rf = 0.02
		beta = 1.2
		rm = 0.08
		exp_ret = capm_expected_return(rf, beta, rm)
		self.assertAlmostEqual(exp_ret, 0.02 + 1.2 * (0.08 - 0.02))
		self.assertEqual(exp_ret, capm_cost_of_equity(rf, beta, rm))


if __name__ == "__main__":
	unittest.main()


