// Currency data and application state
const currencies = {
    'USD': 'US Dollar',
    'EUR': 'Euro',
    'GBP': 'British Pound',
    'JPY': 'Japanese Yen',
    'AUD': 'Australian Dollar',
    'CAD': 'Canadian Dollar',
    'CHF': 'Swiss Franc',
    'CNY': 'Chinese Yuan',
    'INR': 'Indian Rupee',
    'BRL': 'Brazilian Real',
    'RUB': 'Russian Ruble',
    'KRW': 'South Korean Won',
    'SGD': 'Singapore Dollar',
    'HKD': 'Hong Kong Dollar',
    'NZD': 'New Zealand Dollar',
    'SEK': 'Swedish Krona',
    'NOK': 'Norwegian Krone',
    'MXN': 'Mexican Peso',
    'ZAR': 'South African Rand',
    'AED': 'UAE Dirham',
    'SAR': 'Saudi Riyal',
    'EGP': 'Egyptian Pound',
    'TRY': 'Turkish Lira',
    'PLN': 'Polish Zloty',
    'CZK': 'Czech Koruna',
    'HUF': 'Hungarian Forint',
    'DKK': 'Danish Krone',
    'BGN': 'Bulgarian Lev',
    'RON': 'Romanian Leu',
    'HRK': 'Croatian Kuna'
};

let exchangeRates = {};
let lastUpdateTime = 0;
const UPDATE_INTERVAL = 300000; // 5 minutes

// DOM elements
const sourceCurrencySelect = document.getElementById('sourceCurrency');
const targetCurrencySelect = document.getElementById('targetCurrency');
const amountInput = document.getElementById('amount');
const convertBtn = document.getElementById('convertBtn');
const swapBtn = document.getElementById('swapBtn');
const resultDisplay = document.getElementById('resultDisplay');
const errorMessage = document.getElementById('errorMessage');
const converterForm = document.getElementById('converterForm');

// Initialize the application
async function initializeApp() {
    populateCurrencySelects();
    setDefaultCurrencies();
    await fetchExchangeRates();
    attachEventListeners();
}

// Populate currency dropdowns
function populateCurrencySelects() {
    const currencyOptions = Object.entries(currencies)
        .map(([code, name]) => `<option value="${code}">${code} - ${name}</option>`)
        .join('');

    sourceCurrencySelect.innerHTML = '<option value="">Select source currency</option>' + currencyOptions;
    targetCurrencySelect.innerHTML = '<option value="">Select target currency</option>' + currencyOptions;
}

// Set default currencies
function setDefaultCurrencies() {
    sourceCurrencySelect.value = 'USD';
    targetCurrencySelect.value = 'EUR';
    amountInput.value = '100';
}

// Fetch exchange rates from API
async function fetchExchangeRates() {
    const now = Date.now();
    
    // Check if we need to update rates
    if (exchangeRates.USD && (now - lastUpdateTime) < UPDATE_INTERVAL) {
        return;
    }

    try {
        showLoading();
        
        // Using exchangerate-api.com (free tier: 1500 requests/month)
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        exchangeRates = data.rates;
        exchangeRates['USD'] = 1; // Add USD as base
        lastUpdateTime = now;
        
        hideError();
        
    } catch (error) {
        console.error('Error fetching exchange rates:', error);
        
        // Fallback to static rates if API fails
        exchangeRates = {
            'USD': 1, 'EUR': 0.85, 'GBP': 0.73, 'JPY': 110.0,
            'AUD': 1.35, 'CAD': 1.25, 'CHF': 0.92, 'CNY': 6.45,
            'INR': 74.5, 'BRL': 5.2, 'RUB': 75.0, 'KRW': 1180.0,
            'SGD': 1.35, 'HKD': 7.8, 'NZD': 1.42, 'SEK': 8.6,
            'NOK': 8.5, 'MXN': 20.1, 'ZAR': 14.8, 'AED': 3.67,
            'SAR': 3.75, 'EGP': 15.7, 'TRY': 8.5, 'PLN': 3.9,
            'CZK': 21.5, 'HUF': 295.0, 'DKK': 6.4, 'BGN': 1.66,
            'RON': 4.2, 'HRK': 6.4
        };
        
        showError('Using offline exchange rates. Rates may not be current.');
    } finally {
        hideLoading();
    }
}

// Convert currency
function convertCurrency(amount, fromCurrency, toCurrency) {
    if (!exchangeRates[fromCurrency] || !exchangeRates[toCurrency]) {
        throw new Error('Currency not supported');
    }

    // Convert to USD first, then to target currency
    const usdAmount = amount / exchangeRates[fromCurrency];
    const convertedAmount = usdAmount * exchangeRates[toCurrency];
    
    return convertedAmount;
}

// Handle form submission
async function handleConversion(event) {
    event.preventDefault();
    
    const amount = parseFloat(amountInput.value);
    const sourceCurrency = sourceCurrencySelect.value;
    const targetCurrency = targetCurrencySelect.value;

    // Validation
    if (!amount || amount <= 0) {
        showError('Please enter a valid amount');
        return;
    }

    if (!sourceCurrency || !targetCurrency) {
        showError('Please select both source and target currencies');
        return;
    }

    if (sourceCurrency === targetCurrency) {
        displayResult(amount, amount, sourceCurrency, targetCurrency, 1);
        return;
    }

    try {
        // Ensure we have fresh rates
        await fetchExchangeRates();
        
        const convertedAmount = convertCurrency(amount, sourceCurrency, targetCurrency);
        const exchangeRate = exchangeRates[targetCurrency] / exchangeRates[sourceCurrency];
        
        displayResult(amount, convertedAmount, sourceCurrency, targetCurrency, exchangeRate);
        hideError();
        
    } catch (error) {
        console.error('Conversion error:', error);
        showError('Error converting currency. Please try again.');
    }
}

// Display conversion result
function displayResult(originalAmount, convertedAmount, fromCurrency, toCurrency, rate) {
    const formattedOriginal = originalAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    
    const formattedConverted = convertedAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    const formattedRate = rate.toLocaleString('en-US', {
        minimumFractionDigits: 4,
        maximumFractionDigits: 4
    });

    resultDisplay.innerHTML = `
        <div>
            <div class="result-text">
                <i class="fas fa-coins"></i> ${formattedOriginal} ${fromCurrency} = ${formattedConverted} ${toCurrency}
            </div>
            <div class="exchange-rate">
                Exchange Rate: 1 ${fromCurrency} = ${formattedRate} ${toCurrency}
            </div>
        </div>
    `;
    
    resultDisplay.classList.add('has-result');
}

// Swap currencies
function swapCurrencies() {
    const sourceValue = sourceCurrencySelect.value;
    const targetValue = targetCurrencySelect.value;
    
    if (sourceValue && targetValue) {
        sourceCurrencySelect.value = targetValue;
        targetCurrencySelect.value = sourceValue;
        
        // Trigger conversion if amount is entered
        if (amountInput.value) {
            handleConversion(new Event('submit'));
        }
    }
}

// Show loading state
function showLoading() {
    convertBtn.disabled = true;
    convertBtn.innerHTML = '<div class="loading-spinner"></div>Loading rates...';
}

// Hide loading state
function hideLoading() {
    convertBtn.disabled = false;
    convertBtn.innerHTML = '<i class="fas fa-calculator"></i> Convert Currency';
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}

// Hide error message
function hideError() {
    errorMessage.style.display = 'none';
}

// Attach event listeners
function attachEventListeners() {
    converterForm.addEventListener('submit', handleConversion);
    swapBtn.addEventListener('click', swapCurrencies);
    
    // Real-time conversion on input change
    [sourceCurrencySelect, targetCurrencySelect, amountInput].forEach(element => {
        element.addEventListener('change', () => {
            if (amountInput.value && sourceCurrencySelect.value && targetCurrencySelect.value) {
                handleConversion(new Event('submit'));
            }
        });
    });

    // Format amount input
    amountInput.addEventListener('input', (e) => {
        const value = e.target.value;
        if (value < 0) e.target.value = 0;
    });
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeApp);

// Refresh rates periodically
setInterval(fetchExchangeRates, UPDATE_INTERVAL);
