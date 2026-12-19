
from concurrent.futures import ThreadPoolExecutor
from modules import YahooFinance
from bs4 import BeautifulSoup
import justetf_scraping
import requests
import yfinance as yf
import pandas as pd
import re

JUSTETF_URL = "https://www.justetf.com/en/etf-profile.html"
JUSTETF_HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}

# name of each info -> name used in the "Basics" table of the justETF page
JUSTETF_BASICS = {
    "index": "index-name",
    "provider": "fund-provider",
    "distribution_policy": "distribution-policy",
    "distribution_frequency": "distribution-interval",
    "replication": "replication",
    "replication_method": "replication-method",
    "inception_date": "launch-date",
    "domicile": "domicile-country"
}

# general info of an etf (None if not available), read directly from the justETF page
# because the justetf_scraping library looks for them in the wrong table
def get_etf_details(isin):
    response = requests.get(JUSTETF_URL, params={"isin": isin}, headers=JUSTETF_HEADERS, timeout=20)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "html.parser")

    def _get_text(test_id):
        element = soup.find(attrs={"data-testid": test_id})
        return (element.get_text(" ", strip=True) if element else "") or None

    def _get_number(text):
        match = re.search(r"\d[\d,]*(\.\d+)?", text or "")
        return float(match.group().replace(",", "")) if match else None

    details = {name: _get_text(f"tl_etf-basics_value_{field}") for name, field in JUSTETF_BASICS.items()}
    if details["index"] is None:
        raise ValueError(f"justETF info not found for {isin}")
    details["ter"] = _get_number(_get_text("tl_etf-basics_value_ter"))
    details["fund_size"] = _get_number(_get_text("etf-profile-header_fund-size-value-wrapper"))     #millions of EUR
    details["holdings"] = _get_number(_get_text("etf-profile-header_holdings-value"))
    return details

# yahoo has no news about UCITS etfs, so the latest ones about their biggest holdings are used
def get_holdings_news(top_holdings, max_news=4):

    # searched by name: the isin gives the ticker of the local exchange (e.g. ASML.AS), which often has no news
    def _get_news(holding):
        quotes = yf.Search(holding["name"], max_results=1, news_count=0).quotes
        if not quotes or quotes[0].get("quoteType") != "EQUITY":
            return []
        return YahooFinance.get_asset_news(quotes[0]["symbol"])

    # some holdings have no news on yahoo, so a few more are requested
    holdings = top_holdings[:max_news * 2]
    with ThreadPoolExecutor(max_workers=4) as executor:
        news_by_holding = list(executor.map(_get_news, holdings))

    # one news for each holding, then a second one for each holding and so on, until there are enough
    # (the link is used as key because the same news can be about more than one holding)
    selected_news = {}
    while len(selected_news) < max_news and any(news_by_holding):
        for holding_news in news_by_holding:
            while holding_news and holding_news[0]["link"] in selected_news:
                holding_news.pop(0)
            if holding_news and len(selected_news) < max_news:
                news = holding_news.pop(0)
                selected_news[news["link"]] = news
    return sorted(selected_news.values(), key=lambda news: news["timestamp"], reverse=True)

def get_asset_price_from_yahoo(asset, price_timeframe="YTD", reference_currency="USD"):

    # timeframe to interval dict
    timeframes_dict = {
        "1D": {'period': '1d', 'interval': '5m'},
        "1W": {'period': '5d', 'interval': '15m'},
        '1M': {'period': '1mo', 'interval': '15m'},
        '6M': {'period': '6mo', 'interval': '1d'},
        '1Y': {'period': '1y', 'interval': '1d'},
        'YTD': {'period': '1y', 'interval': '1d'},
        'MAX': {'period': 'max', 'interval': '1wk'}
    }

    # if asset is given as a string (asset id/ticker) convert to a yahoo object
    if type(asset) == str:
        asset = yf.Ticker(asset)

    # retrieving asset price history
    asset_df = asset.history(period=timeframes_dict[price_timeframe]['period'],
                             interval=timeframes_dict[price_timeframe]['interval'])
    # the less traded etfs can have no intraday prices: the ones of the last week are used, or else the daily ones
    for interval in ("15m", "1d"):
        if asset_df.empty:
            asset_df = asset.history(period="5d", interval=interval)
    # yahoo sometimes returns days without a price (NaN), which would break the whole page:
    # the last one gets the current market price, the others are removed
    market_price = asset.history_metadata.get("regularMarketPrice")
    if len(asset_df) > 0 and pd.isna(asset_df["Close"].iloc[-1]) and market_price is not None:
        asset_df.loc[asset_df.index[-1], "Close"] = market_price
    asset_df = asset_df.dropna(subset=['Close'])
    asset_df['timestamp'] = asset_df.index.astype('int64')
    if price_timeframe == 'YTD':
        current_year_first_day = int(
            pd.Timestamp(year=pd.Timestamp.now().year, month=1, day=1, tz='UTC').timestamp())
        asset_df = asset_df[asset_df["timestamp"] >= current_year_first_day]

    price_tooltips = asset_df.index.strftime('%b %d %Y %I:%M %p').tolist()

    # adjusting dates based on timeframe
    if price_timeframe == '1D':
        price_labels = asset_df.index.strftime('%H:%M %p').tolist()
    elif price_timeframe == '1W':
        price_labels = asset_df.index.strftime('%a %H:%M %p').tolist()
    elif price_timeframe in ["1M", "6M", "1Y", "YTD"]:
        price_labels = asset_df.index.strftime('%b %d').tolist()
    else:
        price_labels = asset_df.index.strftime('%b %Y').tolist()

    # getting prices and volumes
    historical_prices = asset_df["Close"].values.tolist()
    historical_volumes = asset_df["Volume"].values.tolist()
    return {
        "historical_prices": historical_prices,
        "historical_volumes": historical_volumes,
        "price_labels": price_labels,
        "price_tooltips": price_tooltips,
        "last_price": round(historical_prices[-1], 2),
        "price_change": round((historical_prices[-1] - historical_prices[0]) / historical_prices[0] * 100, 2)
    }

#
def get_asset_information(asset_id, asset_ticker):

    asset_info = {
        "countries": [],
        "sectors": [],
        "top_holdings": [],
        "etf_details": None
    }

    #allocation and general info (the page is shown anyway if justETF is not reachable)
    try:
        asset_overview = justetf_scraping.get_etf_overview(asset_id, include_gettex=False)
        for name in ("countries", "sectors", "top_holdings"):
            asset_info[name] = asset_overview[name]
        asset_info["etf_details"] = get_etf_details(asset_id)
    except Exception as e:
        print(f"Error retrieving the justETF info of {asset_id}: {e}")
        asset_info["has_errors"] = True

    #news about the biggest holdings
    try:
        asset_info["news"] = get_holdings_news(asset_info["top_holdings"])
    except Exception as e:
        print(f"Error retrieving the news of {asset_id}: {e}")
        asset_info["news"] = []
        asset_info["has_errors"] = True

    #get asset price and its currency (it depends on the exchange)
    asset = yf.Ticker(asset_ticker)
    asset_info["price"] = get_asset_price_from_yahoo(asset)
    asset_info["currency"] = asset.history_metadata["currency"]
    return asset_info
