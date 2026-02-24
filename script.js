const form = document.getElementById('coveredCallForm');
const errorEl = document.getElementById('error');
const resultsEl = document.getElementById('results');
const scenarioBody = document.getElementById('scenarioBody');
const resetBtn = document.getElementById('resetBtn');
const expirationInput = document.getElementById('expirationDate');

// Set a default expiration date 30 days from today for easy testing.
const defaultExp = new Date();
defaultExp.setDate(defaultExp.getDate() + 30);
expirationInput.value = defaultExp.toISOString().split('T')[0];

function toNumber(id) {
  const value = document.getElementById(id).value;
  return Number(value || 0);
}

function currency(value) {
  return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function percent(value) {
  return `${value.toFixed(2)}%`;
}

function daysToExpiration(dateStr) {
  const now = new Date();
  const exp = new Date(dateStr);
  const ms = exp.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0);
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function calculate() {
  const ticker = document.getElementById('ticker').value.trim();
  const sharesOwned = toNumber('sharesOwned');
  const costBasis = toNumber('costBasis');
  const currentPrice = toNumber('currentPrice');
  const strikePrice = toNumber('strikePrice');
  const premium = toNumber('premium');
  const contracts = toNumber('contracts');
  const expirationDate = expirationInput.value;
  const fees = toNumber('fees');

  errorEl.textContent = '';

  if (!expirationDate) {
    errorEl.textContent = 'Please select an expiration date.';
    return;
  }

  const coveredShares = contracts * 100;

  // Required validation: covered shares cannot exceed shares owned.
  if (coveredShares > sharesOwned) {
    errorEl.textContent = 'Invalid input: contracts × 100 must be less than or equal to shares owned.';
    resultsEl.innerHTML = '';
    scenarioBody.innerHTML = '';
    return;
  }

  const totalPremiumReceived = (premium * coveredShares) - fees;
  const breakEven = costBasis - premium + (fees / (coveredShares || 1));
  const assignedSaleProceeds = strikePrice * coveredShares;
  const maxProfit = (strikePrice - costBasis) * coveredShares + totalPremiumReceived;
  const coveredCost = costBasis * coveredShares;
  const assignedReturnPct = coveredCost ? (maxProfit / coveredCost) * 100 : 0;
  const premiumYieldPct = coveredCost ? (totalPremiumReceived / coveredCost) * 100 : 0;

  const days = daysToExpiration(expirationDate);
  const annualizedPremiumYieldPct = days > 0 ? premiumYieldPct * (365 / days) : 0;

  const displayTicker = ticker ? `${ticker.toUpperCase()} · ` : '';

  const resultItems = [
    ['Covered Shares', `${coveredShares.toLocaleString()} shares`],
    ['Total Premium Received', currency(totalPremiumReceived)],
    ['Break-even Price', currency(breakEven)],
    ['Max Profit (if assigned)', currency(maxProfit)],
    ['Assigned Sale Proceeds', currency(assignedSaleProceeds)],
    ['Return % on Covered Shares (if assigned)', percent(assignedReturnPct)],
    ['Premium Yield %', percent(premiumYieldPct)],
    ['Annualized Premium Yield %', days > 0 ? percent(annualizedPremiumYieldPct) : 'N/A']
  ];

  resultsEl.innerHTML = resultItems
    .map(([label, value]) => `
      <article class="result-item">
        <span>${displayTicker}${label}</span>
        <strong>${value}</strong>
      </article>
    `)
    .join('');

  renderScenarioTable({
    currentPrice,
    strikePrice,
    coveredShares,
    sharesOwned,
    costBasis,
    totalPremiumReceived,
    fees
  });
}

function scenarioProfitAtExpiration(price, data) {
  const { strikePrice, coveredShares, sharesOwned, costBasis, totalPremiumReceived } = data;

  const uncoveredShares = Math.max(sharesOwned - coveredShares, 0);

  // Covered shares value at expiration: if price exceeds strike, shares are called at strike.
  const coveredExitPrice = Math.min(price, strikePrice);

  const coveredStockPnL = (coveredExitPrice - costBasis) * coveredShares;
  const uncoveredStockPnL = (price - costBasis) * uncoveredShares;

  return coveredStockPnL + uncoveredStockPnL + totalPremiumReceived;
}

function renderScenarioTable(data) {
  const scenarios = [
    ['20% below current', data.currentPrice * 0.8],
    ['10% below current', data.currentPrice * 0.9],
    ['Current price', data.currentPrice],
    ['Strike price', data.strikePrice],
    ['10% above current', data.currentPrice * 1.1],
    ['20% above current', data.currentPrice * 1.2]
  ];

  scenarioBody.innerHTML = scenarios
    .map(([label, rawPrice]) => {
      const price = Number(rawPrice.toFixed(2));
      const pnl = scenarioProfitAtExpiration(price, data);

      return `
        <tr>
          <td>${currency(price)}</td>
          <td>${label}</td>
          <td>${currency(pnl)}</td>
        </tr>
      `;
    })
    .join('');
}

function resetForm() {
  form.reset();

  // Restore the built-in example values for immediate retesting.
  document.getElementById('ticker').value = 'AAPL';
  document.getElementById('sharesOwned').value = 500;
  document.getElementById('costBasis').value = 165;
  document.getElementById('currentPrice').value = 180;
  document.getElementById('strikePrice').value = 190;
  document.getElementById('premium').value = 3.25;
  document.getElementById('contracts').value = 4;
  document.getElementById('fees').value = 4.95;

  const resetExp = new Date();
  resetExp.setDate(resetExp.getDate() + 30);
  expirationInput.value = resetExp.toISOString().split('T')[0];

  errorEl.textContent = '';
  calculate();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  calculate();
});

resetBtn.addEventListener('click', resetForm);

// Initial calculation on page load using the sample values.
calculate();
