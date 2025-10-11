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

A comprehensive web application for financial pricing calculations with interactive visualizations.

---

## Setup Instructions

This project uses Poetry for Python dependency management and a React frontend managed **exclusively with pnpm** for faster, more reliable installs. npm/yarn are no longer supported for this project.

### Backend Setup

1. **Install Poetry dependencies:**

   ```bash
   poetry install
   ```

2. **Start the FastAPI backend:**

   ```bash
   cd backend
   poetry run python main.py
   ```

   The backend will run on [http://localhost:8000](http://localhost:8000)

  ### Optional CAPM Backtesting and AI Summary

  The CAPM endpoint can perform historical backtesting (requires `pandas`) and generate a short AI summary using LangChain/OpenAI. These are optional features.

  - To enable backtesting, ensure `pandas` is available in your environment. Install it with Poetry:

  ```bash
  poetry add pandas
  ```

  - To enable AI summaries, install `langchain` and an LLM provider (example: `openai`) and set the `OPENAI_API_KEY` environment variable:

  ```bash
  poetry add langchain openai
  setx OPENAI_API_KEY "your_api_key_here"
  ```

  If LangChain/OpenAI are not available or the API key is not set, the backend will return a deterministic fallback summary instead of calling the API.


### Frontend Setup

1. Install pnpm if you don't have it:

  ```bash
  npm install -g pnpm
  ```

2. Install frontend dependencies and start the dev server:

  ```bash
  cd frontend
  pnpm install
  pnpm start
  ```

  The frontend will run on [http://localhost:3000](http://localhost:3000)

---


## How the Servers Communicate

When both servers are running:

- The **frontend** (React) runs on [http://localhost:3000](http://localhost:3000)
- The **backend** (FastAPI) runs on [http://localhost:8000](http://localhost:8000)

### Communication Flow

1. The frontend sends HTTP requests to the backend API endpoints (e.g., `/models`, `/price/black-scholes`) using Axios.
2. The backend receives the request, processes the pricing calculation, and returns a JSON response.
3. The frontend receives the response and updates the UI with results and visualizations.

CORS is enabled on the backend to allow requests from the frontend during development.

Proxying: During development, the frontend dev server proxies API requests to the backend, so you do not need to manually configure CORS or change URLs in the frontend code.

Example:

- When you select a model and submit parameters in the frontend, it POSTs to `http://localhost:8000/price/{model}`.
- The backend calculates the result and sends back JSON data, which the frontend displays.

## Usage

1. Open your browser and navigate to [http://localhost:3000](http://localhost:3000)
2. Select a pricing model from the available options
3. Enter the required parameters
4. Click "Calculate Price" to see results
5. View interactive visualizations for each model

---

## API Endpoints

- `GET /models` - Get available pricing models
- `POST /price/black-scholes` - Black-Scholes option pricing
- `POST /price/monte-carlo` - Monte Carlo option pricing
- `POST /price/capm` - CAPM expected return calculation
- `POST /price/dcf` - DCF NPV calculation
- `POST /price/hull-white` - Hull-White bond pricing
- `POST /price/heston` - Heston option pricing

---

## Testing

Run the pricing model tests with Poetry:

```bash
cd pricing
poetry run python tests.py
```

---

## Technologies Used

- **Backend**: FastAPI, Python, NumPy, SciPy
- **Frontend**: React, Plotly.js, Axios
- **Visualization**: Plotly.js interactive charts
- **Styling**: CSS3 with responsive design

---

## Codebase Overview

This section provides a high-level walkthrough of the main parts of the project and how they interact.

### 1. Backend (FastAPI)

- Located in `backend/main.py`.
- Built with **FastAPI** and uses Pydantic models for request validation.
- Defines:
  - `GET /models` to list available pricing models and their parameters.
  - `POST /price/{model}` endpoints for each model (`black-scholes`, `monte-carlo`, `capm`, `dcf`, `hull-white`, `heston`).
- Imports core pricing functions from the `pricing/` directory.
- Returns a JSON response containing:
  - `price`: the computed numeric result.
  - `model`: model name.
  - `parameters`: the input parameters as provided.
  - `visualization_data`: arrays for plotting (e.g., price vs. spot, convergence, yield curve).
- CORS is configured to allow requests from `http://localhost:3000`.

### 2. Pricing Models (Python)

- All model implementations live under the `pricing/` folder:
  - `black_scholes.py`: `black_scholes()`, `black_scholes_greeks()`
  - `monte_carlo.py`: `monte_carlo_option_price()`
  - `capm.py`: `capm_expected_return()`
  - `dcf.py`: `npv()`, `perpetuity_value()`
  - `hull_white.py`: `hull_white_zero_coupon_bond_price_mc()`
  - `heston.py`: `heston_monte_carlo_price()`
- Each function encapsulates the numerical logic and returns raw values to the API.
- The `pricing/tests.py` file contains standalone test cases for validation of model outputs.

### 3. Frontend (React)

- Located in `frontend/src`:
  - `App.js`: main React component that manages state and orchestrates API calls via `axios`.
  - `components/ModelSelector.js`: dropdown for choosing a model.
  - `components/ParameterForm.js`: dynamically generates form fields based on model parameters.
  - `components/ResultDisplay.js`: renders numeric results and Plotly.js charts from `visualization_data`.
- Uses **Plotly.js** (`react-plotly.js`) to render interactive charts in the browser.
- The dev server (via `npm start`/`pnpm start`) proxies API calls to `http://localhost:8000` by default (see CORS). 

---

## License

This project is for educational and research purposes.
