# Financial Pricing Models

A comprehensive web application for financial pricing calculations with interactive visualizations.

## Features

- **Black-Scholes Model**: European option pricing with Greeks calculation
- **Monte Carlo Simulation**: Option pricing using Monte Carlo methods
- **CAPM**: Capital Asset Pricing Model for expected returns
- **DCF**: Discounted Cash Flow analysis
- **Hull-White Model**: Interest rate modeling for bond pricing
- **Heston Model**: Stochastic volatility option pricing
- **Interactive Visualizations**: Plotly.js charts for all models
- **Modern UI**: React frontend with responsive design

## Project Structure

```
├── backend/
│   └── main.py              # FastAPI backend server
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── App.js          # Main app component
│   │   └── App.css         # Styles
│   ├── public/
│   └── package.json        # Frontend dependencies
├── pricing/
│   ├── black_scholes.py    # Black-Scholes implementation
│   ├── monte_carlo.py      # Monte Carlo simulation
│   ├── capm.py            # CAPM model
│   ├── dcf.py             # DCF calculations
│   ├── hull_white.py      # Hull-White model
│   ├── heston.py          # Heston model
│   └── tests.py           # Model validation tests
└── requirements.txt       # Python dependencies
```

## Setup Instructions

### Backend Setup

1. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Start the FastAPI backend**:
   ```bash
   cd backend
   python main.py
   ```
   The backend will run on `http://localhost:8000`

### Frontend Setup

1. **Install Node.js dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Start the React development server**:
   ```bash
   npm start
   ```
   The frontend will run on `http://localhost:3000`

## Usage

1. Open your browser and navigate to `http://localhost:3000`
2. Select a pricing model from the available options
3. Enter the required parameters
4. Click "Calculate Price" to see results
5. View interactive visualizations for each model

## API Endpoints

- `GET /models` - Get available pricing models
- `POST /price/black-scholes` - Black-Scholes option pricing
- `POST /price/monte-carlo` - Monte Carlo option pricing
- `POST /price/capm` - CAPM expected return calculation
- `POST /price/dcf` - DCF NPV calculation
- `POST /price/hull-white` - Hull-White bond pricing
- `POST /price/heston` - Heston option pricing

## Model Descriptions

### Black-Scholes
European option pricing model with constant volatility assumption. Calculates option prices and Greeks (Delta, Gamma, Vega, Theta, Rho).

### Monte Carlo
Option pricing using Monte Carlo simulation with geometric Brownian motion. Shows price convergence as the number of simulation paths increases.

### CAPM
Capital Asset Pricing Model for calculating expected returns based on systematic risk (beta). Visualizes the Security Market Line.

### DCF
Discounted Cash Flow analysis for calculating Net Present Value. Supports custom cash flow timelines and discount rates.

### Hull-White
Interest rate model for pricing zero-coupon bonds. Models mean-reverting short rates with stochastic volatility.

### Heston
Stochastic volatility model for option pricing. Accounts for volatility clustering and leverage effects.

## Testing

Run the pricing model tests:
```bash
cd pricing
python tests.py
```

## Technologies Used

- **Backend**: FastAPI, Python, NumPy, SciPy
- **Frontend**: React, Plotly.js, Axios
- **Visualization**: Plotly.js interactive charts
- **Styling**: CSS3 with responsive design

## License

This project is for educational and research purposes.