/*
  Approach
  --------
  1. On load, fetch the full rate table for a base currency (USD) from a free,
     no-key API: https://open.er-api.com/v6/latest/USD
  2. Populate both <select> elements from the returned currency list.
  3. Whenever amount / fromCurrency / toCurrency changes, recompute the
     converted value client-side using the cached rate table (no repeated
     network calls needed for every keystroke).
  4. Input is debounced so we don't recalculate on every single keypress.
*/

const API_URL = 'https://open.er-api.com/v6/latest/USD';

const amountEl = document.getElementById('amount');
const fromEl = document.getElementById('fromCurrency');
const toEl = document.getElementById('toCurrency');
const convertedEl = document.getElementById('convertedAmount');
const statusEl = document.getElementById('status');
const updatedEl = document.getElementById('updated');
const rateLine = document.getElementById('rateLine');
const rateText = document.getElementById('rateText');
const rateSmall = document.getElementById('rateSmall');
const swapBtn = document.getElementById('swapBtn');

let rates = null; // { USD: 1, INR: 83.1, EUR: 0.91, ... }

function setStatus(message, kind){
  statusEl.textContent = message || '';
  statusEl.className = 'status' + (kind ? ' ' + kind : '');
}

async function loadRates(){
  setStatus('Fetching live exchange rates…', 'loading');
  try{
    const response = await fetch(API_URL);
    if(!response.ok) throw new Error('Network response was not OK (' + response.status + ')');

    const data = await response.json();
    if(data.result !== 'success') throw new Error('API did not return success');

    rates = data.rates;
    populateCurrencyDropdowns(Object.keys(rates));
    fromEl.value = 'USD';
    toEl.value = 'INR' in rates ? 'INR' : Object.keys(rates)[0];

    updatedEl.textContent = 'Rates last updated: ' + new Date(data.time_last_update_utc).toLocaleString();
    setStatus('', '');
    convert();
  }catch(err){
    console.error(err);
    setStatus('Could not load exchange rates. Check your connection and reload.', 'error');
  }
}

function populateCurrencyDropdowns(currencyCodes){
  const optionsHtml = currencyCodes
    .sort()
    .map(code => `<option value="${code}">${code}</option>`)
    .join('');
  fromEl.innerHTML = optionsHtml;
  toEl.innerHTML = optionsHtml;
}

function convert(){
  if(!rates) return;

  const amount = parseFloat(amountEl.value);
  const from = fromEl.value;
  const to = toEl.value;

  if(isNaN(amount) || from === '' || to === ''){
    convertedEl.value = '';
    rateLine.hidden = true;
    return;
  }

  // rates are all relative to USD (the API's base), so convert via USD:
  const amountInUsd = amount / rates[from];
  const result = amountInUsd * rates[to];

  convertedEl.value = result.toLocaleString(undefined, { maximumFractionDigits: 4 });

  const oneUnitRate = rates[to] / rates[from];
  rateText.textContent = `1 ${from} = ${oneUnitRate.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${to}`;
  rateSmall.textContent = 'via USD base table';
  rateLine.hidden = false;
}

// Debounce: only run convert() after the user pauses typing for 250ms
function debounce(fn, delay){
  let timer = null;
  return function(...args){
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

const debouncedConvert = debounce(convert, 250);

amountEl.addEventListener('input', debouncedConvert);
fromEl.addEventListener('change', convert);
toEl.addEventListener('change', convert);

swapBtn.addEventListener('click', () => {
  const temp = fromEl.value;
  fromEl.value = toEl.value;
  toEl.value = temp;
  convert();
});

loadRates();
