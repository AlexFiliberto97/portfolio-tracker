import yfinance as yf
import threading
import time

# currencies that can be chosen to show the prices
CURRENCIES = ["EUR", "USD", "GBP", "CHF", "JPY", "CAD", "AUD", "SEK", "NOK", "DKK", "HKD"]

# some prices are in hundredths of a currency (e.g. the London stocks are in pence, corn is in cents)
HUNDREDTHS = {"GBp": "GBP", "GBX": "GBP", "USX": "USD", "ZAc": "ZAR", "ILA": "ILS"}

# the rates are kept in memory for a few minutes
RATES_DURATION = 300
rates_cache = {}
lock = threading.Lock()


# how much of the currency is worth 1 USD
def get_usd_rate(currency):
    if currency == "USD":
        return 1
    with lock:
        cached_time, rate = rates_cache.get(currency, (0, None))
        if time.time() - cached_time > RATES_DURATION:
            rate = yf.Ticker(f"{currency}=X").fast_info["lastPrice"]
            rates_cache[currency] = (time.time(), rate)
        return rate


def convert(price, from_currency, to_currency):
    if from_currency in HUNDREDTHS:
        price, from_currency = price / 100, HUNDREDTHS[from_currency]
    if from_currency == to_currency:
        return price
    return price / get_usd_rate(from_currency) * get_usd_rate(to_currency)
