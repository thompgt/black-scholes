import unittest
loader = unittest.TestLoader()
suite = loader.discover('pricing')
runner = unittest.TextTestRunner(verbosity=2)
result = runner.run(suite)
if not result.wasSuccessful():
    raise SystemExit(1)
