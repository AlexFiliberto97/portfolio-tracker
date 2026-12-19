from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from modules import CryptoPrices
from modules import Currencies
from modules import utils
import yfinance as yf
import pandas as pd
import threading
import requests
import time

# the price histories are kept in memory for a few minutes, so changing portfolio or period is immediate
HISTORY_DURATION = 300
history_cache = {}
history_locks = {}
locks_lock = threading.Lock()

BINANCE_MAX_CANDLES = 1000
BINANCE_FIRST_DAY = pd.Timestamp("2017-07-01", tz="UTC")

# the first date of each period, None for all the history
PERIOD_STARTS = {
    "1M": lambda today: today - pd.DateOffset(months=1),
    "6M": lambda today: today - pd.DateOffset(months=6),
    "1Y": lambda today: today - pd.DateOffset(years=1),
    "YTD": lambda today: pd.Timestamp(year=today.year, month=1, day=1) - pd.Timedelta(days=1),
    "MAX": lambda today: None
}


# ---------------------------------------- price histories ----------------------------------------

# result of load() kept in memory, two threads never load the same thing together
def get_cached(key, load):
    with locks_lock:
        lock = history_locks.setdefault(key, threading.Lock())
    with lock:
        cached_time, result = history_cache.get(key, (0, None))
        if time.time() - cached_time > HISTORY_DURATION:
            result = load()
            history_cache[key] = (time.time(), result)
        return result


def get_binance_candles(symbol, interval, start):
    candles = []
    while True:
        response = requests.get("https://api.binance.com/api/v3/klines", timeout=15, params={
            "symbol": symbol, "interval": interval, "limit": BINANCE_MAX_CANDLES, "startTime": int(start.timestamp() * 1000)
        })
        response.raise_for_status()
        page = response.json()
        candles += page
        if len(page) < BINANCE_MAX_CANDLES:
            break
        start = pd.Timestamp(page[-1][0] + 1, unit="ms", tz="UTC")
    prices = [float(candle[4]) / CryptoPrices.BINANCE_PACKS.get(symbol, 1) for candle in candles]
    return pd.Series(prices, index=pd.to_datetime([candle[0] for candle in candles], unit="ms", utc=True), dtype=float)


# yahoo sometimes doesn't have the price of the last day: the current market price is always right
def add_market_price(prices, metadata):
    price, timestamp = metadata.get("regularMarketPrice"), metadata.get("regularMarketTime")
    if price is None or timestamp is None or prices.empty:
        return prices
    #yfinance gives the time as a number or as a date
    market_time = pd.Timestamp(timestamp, unit="s", tz="UTC") if isinstance(timestamp, (int, float)) else pd.Timestamp(timestamp)
    market_time = market_time.tz_convert(prices.index.tz)
    prices = prices[prices.index <= market_time].copy()
    prices.loc[market_time] = float(price)
    return prices


# prices by day (or by utc time, if intraday) and their currency
def load_history(asset_info, is_intraday):
    if asset_info["asset_type"] == "crypto":
        start = pd.Timestamp.now(tz="UTC") - pd.Timedelta(days=8) if is_intraday else BINANCE_FIRST_DAY
        prices = get_binance_candles(asset_info["asset_id"], "15m" if is_intraday else "1d", start)
        currency = "USD"
    else:
        #the etfs are identified by their isin, but yahoo needs the ticker
        asset = yf.Ticker(asset_info["asset_ticker"] if asset_info["asset_type"] == "etf" else asset_info["asset_id"])
        #not adjusted for the dividends: these are the prices really paid
        if is_intraday:
            #some days more than a week, to have the last price before it
            start = pd.Timestamp.now().normalize() - pd.Timedelta(days=12)
            prices = asset.history(start=start, interval="15m", auto_adjust=False)["Close"].dropna()
        else:
            prices = asset.history(period="max", interval="1d", auto_adjust=False)["Close"].dropna()
            if len(prices) <= 1:     #some commodities (e.g. cocoa) only have the hourly prices
                prices = asset.history(period="730d", interval="1h", auto_adjust=False)["Close"].dropna()
        currency = asset.history_metadata["currency"]
        prices = add_market_price(prices, asset.history_metadata)
    if prices.empty:
        raise ValueError("no prices")
    if is_intraday:
        prices.index = prices.index.tz_convert("UTC")
    else:
        prices = prices.groupby(prices.index.tz_localize(None).normalize()).last()
    return prices, currency


def get_history(asset_info, is_intraday=False):
    return get_cached((asset_info["asset_id"], is_intraday), lambda: load_history(asset_info, is_intraday))


# how much of the currency was worth 1 USD, by day
def get_usd_rates(currency):
    def _load():
        rates = yf.Ticker(f"{currency}=X").history(period="max", interval="1d")["Close"].dropna()
        return rates.groupby(rates.index.tz_localize(None).normalize()).last()
    return get_cached(currency, _load)


# values of the series on the given dates: the last ones known, or the first one for the dates before all of them
def get_values_on(series, dates):
    return series.reindex(series.index.union(dates)).ffill().bfill().reindex(dates)


# how much 1 unit of a currency was worth in another one on the given days
def get_rates_on(from_currency, to_currency, days):
    divisor = 1
    if from_currency in Currencies.HUNDREDTHS:
        divisor, from_currency = 100, Currencies.HUNDREDTHS[from_currency]
    rates = pd.Series(1 / divisor, index=days)
    if from_currency != to_currency:
        if from_currency != "USD":
            rates = rates / get_values_on(get_usd_rates(from_currency), days)
        if to_currency != "USD":
            rates = rates * get_values_on(get_usd_rates(to_currency), days)
    return rates


# closing price of an asset on a day, suggested when a purchase is added
# (the last one before it if there were no trades, None if the asset didn't exist yet)
def get_price_on(asset_info, day):
    prices, currency = get_history(asset_info)
    prices = prices[prices.index <= pd.Timestamp(day)]
    return {"price": float(prices.iloc[-1]) if len(prices) > 0 else None, "currency": currency}


# ------------------------------------------- portfolio -------------------------------------------

def get_gain(value, invested):
    return {"amount": value - invested, "percentage": (value / invested - 1) * 100 if invested > 0 else None}


# everything shown in the page about some purchases (of one portfolio, or of all of them)
# assets: info of each asset by id, currency: the one of all the values
def get_details(purchases, assets, currency, period):
    if not purchases:
        return {"currency": currency, "holdings": [], "chart": None}

    is_intraday = period in ("1D", "1W")
    today = pd.Timestamp.now().normalize()
    purchases = pd.DataFrame(purchases)
    purchases["date"] = pd.to_datetime(purchases["date"])
    asset_ids = list(dict.fromkeys(purchases["asset_id"]))

    #histories of all the assets: without them an asset is worth what it was paid
    def _load(asset_id):
        histories = []
        for intraday in ([False, True] if is_intraday else [False]):
            try:
                histories.append(get_history(assets[asset_id], intraday))
            except Exception as e:
                print(f"[Portfolios] {asset_id} {'intraday ' if intraday else ''}prices not available: {e!r}")
                histories.append(None)
        return histories

    with ThreadPoolExecutor(max_workers=8) as executor:
        histories = dict(zip(asset_ids, executor.map(_load, asset_ids)))

    #cost of each purchase in the currency of the portfolio, with the exchange rate of its day
    purchases["cost"] = [
        row.quantity * row.price * get_rates_on(row.currency, currency, pd.DatetimeIndex([row.date])).iloc[0]
        for row in purchases.itertuples()
    ]

    #days (or times) of the chart: all the ones with at least a price
    index = pd.DatetimeIndex([])
    if is_intraday:
        index = index.tz_localize("UTC")
    for daily, *intraday in histories.values():
        history = intraday[0] if is_intraday else daily
        if history:
            index = index.union(history[0].index)
    if is_intraday:
        local_index = index.tz_convert(datetime.now().astimezone().tzinfo) if len(index) > 0 else index
        days = local_index.tz_localize(None).normalize()
        start = (days[-1] if period == "1D" else today - pd.Timedelta(days=7)) if len(days) > 0 else today
        first_row = max(days.searchsorted(start) - 1, 0)     #the last price before the period is the starting point
    else:
        index = index.union(pd.DatetimeIndex([today]))
        days = local_index = index
        start = PERIOD_STARTS[period](today)
        first_row = 0 if start is None else max(index.searchsorted(start, side="right") - 1, 0)
    index, local_index, days = index[first_row:], local_index[first_row:], days[first_row:]

    #value of each asset and money invested in each moment
    values = pd.Series(0.0, index=range(len(index)))
    invested = pd.Series(0.0, index=range(len(index)))
    holdings = []
    for asset_id in asset_ids:
        asset_purchases = purchases[purchases["asset_id"] == asset_id]
        quantity, cost = asset_purchases["quantity"].sum(), asset_purchases["cost"].sum()
        daily, *intraday = histories[asset_id]
        has_prices = daily is not None
        last_price, value = None, cost
        if has_prices:
            last_price = float(daily[0].iloc[-1])
            value = quantity * last_price * get_rates_on(daily[1], currency, pd.DatetimeIndex([today])).iloc[0]

        if has_prices and len(index) > 0:
            if is_intraday and intraday[0]:
                prices = get_values_on(intraday[0][0], index)
            else:
                prices = get_values_on(daily[0], days.unique()).reindex(days)
            unit_values = prices.to_numpy() * get_rates_on(daily[1], currency, days.unique()).reindex(days).to_numpy()
        else:
            unit_values = cost / quantity
        for purchase in asset_purchases.itertuples():
            is_owned = days >= purchase.date
            values += is_owned * purchase.quantity * unit_values
            invested += is_owned * purchase.cost

        #average price in the currency of the asset
        holdings.append({
            "asset_id": asset_id,
            "quantity": quantity,
            "average_price": (asset_purchases["quantity"] * asset_purchases["price"]).sum() / quantity,
            "last_price": last_price,
            "price_currency": daily[1] if has_prices else asset_purchases["currency"].iloc[0],
            "value": value,
            "gain": get_gain(value, cost) if has_prices else None
        })

    total = sum(holding["value"] for holding in holdings)
    total_invested = purchases["cost"].sum()
    for holding in holdings:
        holding["weight"] = holding["value"] / total * 100 if total > 0 else 0
    holdings.sort(key=lambda holding: -holding["value"])

    #the chart starts from the first purchase, and ends with the total shown in the page
    if len(index) > 0:
        values.iloc[-1], invested.iloc[-1] = total, total_invested
    is_started = (invested > 0).to_numpy()
    values, invested, local_index = values[is_started].tolist(), invested[is_started].tolist(), local_index[is_started]
    chart, period_gain = None, None
    if len(values) > 0:
        if len(values) == 1:     #everything was bought today
            values, invested, local_index = [invested[0], total], invested * 2, local_index.append(local_index)
            start_value, start_invested = 0, 0
        else:
            #the value before the period, or nothing if the portfolio didn't exist yet
            is_older = is_started[0] and start is not None
            start_value, start_invested = (values[0], invested[0]) if is_older else (0, 0)
        #value without any gain in the period: the starting one and the purchases made since then
        baseline = [start_value - start_invested + amount for amount in invested]
        period_gain = get_gain(total, baseline[-1])
        label_format = {"1D": "%H:%M %p", "1W": "%a %H:%M %p", "MAX": "%b %Y"}.get(period, "%b %d")
        chart = {
            "values": values,
            "invested": invested,
            "changes": [(value / base - 1) * 100 if base > 0 else 0 for value, base in zip(values, baseline)],
            "labels": local_index.strftime(label_format).tolist(),
            "tooltips": local_index.strftime("%b %d %Y %I:%M %p").tolist()
        }

    return utils.sanitize_data({
        "currency": currency,
        "value": total,
        "invested": total_invested,
        "gain": get_gain(total, total_invested),
        "period_gain": period_gain,
        "holdings": holdings,
        "chart": chart
    })
