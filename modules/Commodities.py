from modules.YahooFinance import get_asset_price_from_yahoo, get_or_default, format_news
from modules.utils import *
from yfinance.data import YfData
import yfinance as yf
import pandas as pd

# letters used in the tickers of the futures for the delivery month (e.g. ZCH27.CBT is corn, March 2027)
MONTH_CODES = "FGHJKMNQUVXZ"

ALL_MONTHS = tuple(range(1, 13))

# when yahoo moves from a contract to the next one the price jumps, even if the market has not moved.
# these functions return the position, among the trading days of the month, of the first day of the new contract
# (None if it's not found)

def first_day(days):
    return 0

# e.g. 2: the day before the last one
def day_from_end(position):
    return lambda days: len(days) - position

# first trading day from the given day of the month
def from_day(day):
    return lambda days: next((i for i, d in enumerate(days) if d.day >= day), None)

# WTI: the contract ends 3 trading days before the 25th (4 if the 25th is not a trading day)
def wti_roll(days):
    days_before = sum(d.day < 25 for d in days)
    return days_before - (2 if any(d.day == 25 for d in days) else 3)

def last_wednesday(days):
    return max((i for i, d in enumerate(days) if d.weekday() == 2), default=None)

# the day after the last thursday (in november the one before thanksgiving)
def feeder_cattle_roll(days):
    thursdays = [i for i, d in enumerate(days) if d.weekday() == 3 and (d.month != 11 or d.day <= 21)]
    return thursdays[-1] + 1 if thursdays else None

def milk_roll(days):
    return next((i for i, d in enumerate(days) if d.weekday() == 2 and d.day <= 5), None)

# commodity: (day of the change, months in which the contract changes)
# gold, silver and copper are not here: their contracts have almost the same price, so there is no jump
GRAIN_MONTHS = (3, 5, 7, 9, 12)
CONTRACT_ROLLS = {
    "PL=F": (first_day, ALL_MONTHS),
    "PA=F": (first_day, ALL_MONTHS),
    "ALI=F": (day_from_end(2), ALL_MONTHS),
    "TIO=F": (first_day, ALL_MONTHS),
    "HRC=F": (last_wednesday, ALL_MONTHS),
    "CL=F": (wti_roll, ALL_MONTHS),
    "BZ=F": (first_day, ALL_MONTHS),
    "NG=F": (day_from_end(2), ALL_MONTHS),
    "TTF=F": (day_from_end(1), ALL_MONTHS),
    "RB=F": (first_day, ALL_MONTHS),
    "HO=F": (first_day, ALL_MONTHS),
    "ZC=F": (from_day(15), GRAIN_MONTHS),
    "ZW=F": (from_day(15), GRAIN_MONTHS),
    "KE=F": (from_day(15), GRAIN_MONTHS),
    "ZO=F": (from_day(15), GRAIN_MONTHS),
    "ZS=F": (from_day(15), (1, 3, 5, 7, 8, 9, 11)),
    "ZM=F": (from_day(15), (1, 3, 5, 7, 8, 9, 10, 12)),
    "ZL=F": (from_day(15), (1, 3, 5, 7, 8, 9, 10, 12)),
    "ZR=F": (from_day(15), (1, 3, 5, 7, 9, 11)),
    "KC=F": (day_from_end(8), GRAIN_MONTHS),
    "SB=F": (first_day, (3, 5, 7, 10)),
    "OJ=F": (day_from_end(14), (1, 3, 5, 7, 9, 11)),
    "LBR=F": (from_day(16), (1, 3, 5, 7, 9, 11)),
    "LE=F": (first_day, (1, 3, 5, 7, 9, 11)),
    "GF=F": (feeder_cattle_roll, (1, 3, 4, 5, 8, 9, 10, 11)),
    "HE=F": (lambda days: 10, (2, 4, 5, 6, 7, 8, 10, 12)),
    "DC=F": (milk_roll, ALL_MONTHS)
}


# average return of each month of the year in the last years, None if the history is too short
# the returns of the days in which the contract changes are not counted
def get_seasonality(asset, max_years=20, min_years=3):
    prices = asset.history(period="max", interval="1d")["Close"].dropna()
    prices = prices[prices > 0]
    prices.index = prices.index.tz_localize(None)
    growth = 1 + prices.pct_change()
    get_roll_position, roll_months = CONTRACT_ROLLS.get(asset.ticker, (None, ()))

    current_month = pd.Timestamp.now().to_period("M")
    months = growth.groupby(growth.index.to_period("M"))
    returns = {}
    for month, month_growth in months:
        #the current month is not complete, and without the previous one the return would cover more than a month
        if month == current_month or month - 1 not in months.groups:
            continue
        if month.month in roll_months:
            position = get_roll_position(list(month_growth.index))
            if position is not None and 0 <= position < len(month_growth):
                month_growth = month_growth.drop(month_growth.index[position])
        returns[month] = (month_growth.prod() - 1) * 100

    month_returns = [
        pd.Series([value for month, value in returns.items() if month.month == number][-max_years:], dtype=float)
        for number in ALL_MONTHS
    ]
    if min(len(r) for r in month_returns) < min_years:
        return None
    return {
        "labels": [calendar.month_abbr[month] for month in ALL_MONTHS],
        "values": [round(float(r.mean()), 2) + 0.0 for r in month_returns],     #+ 0.0 turns -0.0 into 0.0
        "positive_years": [int((r > 0).sum()) for r in month_returns],
        "years": [len(r) for r in month_returns]
    }


# price of the contracts with delivery in the next months, None if there are not enough of them
# all the months are returned, so they are evenly spaced in the chart: the ones without a contract have None as price
# contract: ticker of any contract of the commodity (e.g. ZCH27.CBT)
def get_futures_curve(contract, years=2, min_contracts=3):
    if not contract:
        return None
    name, exchange = contract.split(".")
    now = pd.Timestamp.now(tz="UTC")
    tickers = {
        f"{name[:-3]}{code}{year % 100:02d}.{exchange}": (year, month)
        for year in range(now.year, now.year + years + 1)
        for month, code in enumerate(MONTH_CODES, start=1)
    }
    response = YfData().get("https://query1.finance.yahoo.com/v7/finance/quote", params={"symbols": ",".join(tickers)})
    response.raise_for_status()

    prices = {}
    for quote in response.json()["quoteResponse"]["result"]:
        #expired contracts and the ones not traded recently (their price is old) are discarded
        is_expired = quote.get("expireDate", 0) < now.normalize().timestamp()
        is_old = quote.get("regularMarketTime", 0) < (now - pd.Timedelta(days=7)).timestamp()
        if is_expired or is_old or not quote.get("regularMarketPrice") or not quote.get("openInterest"):
            continue
        year, month = tickers[quote["symbol"]]
        if (year, month) <= (now.year + years, now.month):
            prices[pd.Period(year=year, month=month, freq="M")] = quote["regularMarketPrice"]
    if len(prices) < min_contracts:
        return None
    months = pd.period_range(min(prices), max(prices), freq="M")
    return {
        "labels": [month.strftime("%b %Y") for month in months],
        "values": [prices.get(month) for month in months]
    }


# how many ounces of silver are needed to buy one of gold, one value per week
def get_gold_silver_ratio(years=15):
    gold, silver = (
        yf.Ticker(ticker).history(period=f"{years}y", interval="1d")["Close"].dropna() for ticker in ("GC=F", "SI=F")
    )
    ratio = (gold / silver).dropna()     #only the days with both prices
    ratio = ratio.groupby(ratio.index.tz_localize(None).to_period("W")).tail(1)
    return {
        "dates": ratio.index.strftime("%Y-%m-%d").tolist(),
        "values": [round(value, 2) for value in ratio.tolist()]
    }


# retrieving the latest news about a commodity
# yahoo also links news that only mention it, so the ones with its name in the title come first
# and the others are used only to have at least min_news of them
def get_commodity_news(ticker, keywords, max_news=8, min_news=4):
    news = {}
    for query in (ticker, f"{keywords[0]} prices"):
        for n in yf.Search(query, max_results=1, news_count=20).news:
            if not n["title"].startswith("BC-"):     #tables of prices
                news[n["title"]] = n
    news = sorted(news.values(), key=lambda n: n["providerPublishTime"], reverse=True)

    title_regex = re.compile(rf"\b({'|'.join(keywords)})s?\b")
    relevant_news = [n for n in news if title_regex.search(n["title"].lower().replace("-", " "))]
    other_news = [n for n in news if n not in relevant_news and ticker in n.get("relatedTickers", [])]
    selected_news = relevant_news[:max_news]
    selected_news += other_news[:max(0, min_news - len(selected_news))]
    selected_news.sort(key=lambda n: n["providerPublishTime"], reverse=True)
    return [format_news(n) for n in selected_news]


# info about the futures contract, the ones not available are None
def get_contract_details(info, asset_info):
    expiry_date = pd.Timestamp(info["expireDate"], unit="s") if info.get("expireDate") else None
    if expiry_date is not None and expiry_date < pd.Timestamp.now().normalize():     #not updated by yahoo
        expiry_date = None
    return {
        "price_unit": asset_info["price_unit"],
        "contract_size": asset_info["contract_size"],
        "exchange": {"NY Mercantile": "NYMEX"}.get(info.get("fullExchangeName"), info.get("fullExchangeName")),
        "expiry_date": f"{expiry_date.day} {expiry_date:%B %Y}" if expiry_date is not None else None,
        "open_interest": info.get("openInterest"),
        "year_high": info.get("fiftyTwoWeekHigh"),
        "year_low": info.get("fiftyTwoWeekLow")
    }


# retrieving commodity info from yahoo finance
def get_commodity_information(asset_info):
    asset = yf.Ticker(asset_info["asset_id"])
    errors = []
    price = get_asset_price_from_yahoo(asset)
    info = get_or_default(lambda: asset.info, errors, {})
    is_precious_metal = asset_info["asset_id"] in ("GC=F", "SI=F")
    return sanitize_data({
        "price": price,
        "currency": asset.history_metadata["currency"],
        "seasonality": get_or_default(lambda: get_seasonality(asset), errors),
        "contract_details": get_contract_details(info, asset_info),
        "futures_curve": get_or_default(lambda: get_futures_curve(info.get("underlyingSymbol")), errors),
        "gold_silver_ratio": get_or_default(get_gold_silver_ratio, errors) if is_precious_metal else None,
        "news": get_or_default(lambda: get_commodity_news(asset_info["news_ticker"], asset_info["news_keywords"]), errors, []),
        "has_errors": len(errors) > 0
    })
