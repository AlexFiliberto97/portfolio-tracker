from concurrent.futures import ThreadPoolExecutor
from modules import CryptoPrices
from modules import YahooFinance
from modules import utils
import yfinance as yf
import pandas as pd
import requests
import time

# the prices are kept in memory for a few minutes, so going back to the page is immediate
PRICES_DURATION = 300
prices_cache = {}


# change (%) between two prices
def get_change(start_price, end_price):
    return round((end_price / start_price - 1) * 100, 2)


# last price, changes and prices of the last month of an asset
def get_summary(asset_info):
    if asset_info["asset_type"] == "crypto":
        asset_id = asset_info["asset_id"]
        price = CryptoPrices.get_asset_price_from_binance(asset_id, "1Y")
        currency = "USD"
        response = requests.get("https://api.binance.com/api/v3/ticker/24hr", params={"symbol": asset_id}, timeout=15)
        response.raise_for_status()
        day_change = round(float(response.json()["priceChangePercent"]), 2)
    else:
        #the etfs are identified by their isin, but yahoo needs the ticker
        is_etf = asset_info["asset_type"] == "etf"
        asset = yf.Ticker(asset_info["asset_ticker"] if is_etf else asset_info["asset_id"])
        price = YahooFinance.get_asset_price_from_yahoo(asset, "1Y")
        currency = asset.history_metadata["currency"]
        day_change = None

    dates = pd.to_datetime(price["price_tooltips"], format="%b %d %Y %I:%M %p")
    prices = pd.Series(price["historical_prices"], index=dates)
    last_date, last_price = prices.index[-1], prices.iloc[-1]
    if day_change is None and len(prices) > 1:
        day_change = get_change(prices.iloc[-2], last_price)

    #change from the last price before the given date, None if the asset was not traded yet
    def _get_change_from(date):
        previous_prices = prices[prices.index <= date]
        return get_change(previous_prices.iloc[-1], last_price) if len(previous_prices) > 0 else None

    #same prices used by the YTD and 1Y charts, the tolerance is for the days without trades
    year_start = pd.Timestamp(year=last_date.year, month=1, day=1)
    year_prices = prices[prices.index >= year_start]
    tolerance = pd.Timedelta(days=10)
    has_ytd = prices.index[0] <= year_start + tolerance
    has_year = prices.index[0] <= last_date - pd.Timedelta(days=365) + tolerance

    month_start = last_date - pd.DateOffset(months=1)
    return utils.sanitize_data({
        "currency": currency,
        "last_price": price["last_price"],
        "changes": {
            "1D": day_change,
            "1W": _get_change_from(last_date - pd.Timedelta(days=7)),
            "1M": _get_change_from(month_start),
            "YTD": get_change(year_prices.iloc[0], last_price) if has_ytd else None,
            "1Y": get_change(prices.iloc[0], last_price) if has_year else None
        },
        "trend": prices[prices.index >= month_start].tolist()
    })


# summary of each asset by id, None for the ones not available
def get_summaries(assets):

    def _get_summary(asset_info):
        asset_id = asset_info["asset_id"]
        cached_time, summary = prices_cache.get(asset_id, (0, None))
        if time.time() - cached_time < PRICES_DURATION:
            return summary
        try:
            summary = get_summary(asset_info)
        except Exception as e:
            print(f"[Favorites] {asset_id} price not available: {e!r}")
            return None
        prices_cache[asset_id] = (time.time(), summary)
        return summary

    with ThreadPoolExecutor(max_workers=8) as executor:
        summaries = executor.map(_get_summary, assets)
        return {asset_info["asset_id"]: summary for asset_info, summary in zip(assets, summaries)}
