
from modules.utils import *
from yfinance.data import YfData
import yfinance as yf
import pandas as pd

# timeframes without intraday prices
DAILY_TIMEFRAMES = ("6M", "1Y", "YTD", "MAX")

# retrieving asset historical price based on price_timeframe
def get_asset_price_from_yahoo(asset, price_timeframe="YTD", reference_currency="USD"):

    #timeframe to interval dict
    timeframes_dict = {
        "1D": {'period': '1d', 'interval': '5m'},
        "1W": {'period': '5d', 'interval': '15m'},
        '1M': {'period': '1mo', 'interval': '15m'},
        '6M': {'period': '6mo', 'interval': '1d'},
        '1Y': {'period': '1y', 'interval': '1d'},
        'YTD': {'period': '1y', 'interval': '1d'},
        'MAX': {'period': 'max', 'interval': '1wk'}
    }

    #if asset is given as a string (asset id/ticker) convert to a yahoo object
    if type(asset) == str:
        asset = yf.Ticker(asset)

    # retrieving asset price history
    asset_df = asset.history(period=timeframes_dict[price_timeframe]['period'], interval=timeframes_dict[price_timeframe]['interval'])
    # the less traded stocks can have no intraday prices: the ones of the last week are used, or else the daily ones
    for interval in ("15m", "1d"):
        if asset_df.empty:
            asset_df = asset.history(period="5d", interval=interval)
    # some commodities (e.g. cocoa) have no daily prices: they are taken from the hourly ones (last 2 years only)
    if len(asset_df) <= 1 and price_timeframe in DAILY_TIMEFRAMES:
        period = "730d" if price_timeframe == "MAX" else timeframes_dict[price_timeframe]['period']
        hourly_df = asset.history(period=period, interval="1h").dropna(subset=['Close'])
        if len(hourly_df) > 0:
            asset_df = hourly_df.resample("W-FRI" if price_timeframe == "MAX" else "D").agg({"Close": "last", "Volume": "sum"})
            asset_df = asset_df.dropna(subset=['Close'])
    # yahoo sometimes returns days without a price (NaN), which would break the whole page:
    # the last one gets the current market price, the others are removed
    market_price = asset.history_metadata.get("regularMarketPrice")
    if len(asset_df) > 0 and pd.isna(asset_df["Close"].iloc[-1]) and market_price is not None:
        asset_df.loc[asset_df.index[-1], "Close"] = market_price
    asset_df = asset_df.dropna(subset=['Close'])
    asset_df['timestamp'] = asset_df.index.astype('int64')
    if price_timeframe == 'YTD':
        current_year_first_day = int(pd.Timestamp(year=pd.Timestamp.now().year, month=1, day=1, tz='UTC').timestamp())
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
    #historical_prices = prices_currency_conversion(asset_df["Close"].values.tolist(), asset.info["currency"], reference_currency)
    historical_prices = asset_df["Close"].values.tolist()
    historical_volumes = asset_df["Volume"].values.tolist()

    #asset_info["price"]["historical_prices"] = h_prices
    #asset_info["price"]["historical_volumes"] = h_volumes
    #asset_info["price"]["price_labels"] = price_labels
    #asset_info["price"]["price_tooltips"] = price_tooltips
    #asset_info["price"]["last_price"] = round(h_prices[-1], 2)
    #asset_info["price"]["price_change"] = round((h_prices[-1] - h_prices[0]) / h_prices[0] * 100, 2)
    return {
        "historical_prices": historical_prices,
        "historical_volumes": historical_volumes,
        "price_labels": price_labels,
        "price_tooltips": price_tooltips,
        "last_price": round(historical_prices[-1], 2 if historical_prices[-1] >= 1 else 4),
        "price_change": round((historical_prices[-1] - historical_prices[0]) / historical_prices[0] * 100, 2)
    }




    #return historical_prices, historical_volumes, price_labels, price_tooltips


# retrieving asset analyst recommendations
def get_asset_analyst_recommendations(asset):
    recs = asset.recommendations
    if "strongSell" not in recs.columns:     #no analysts follow the stock
        return None
    return {
        "labels": get_recent_months_labels(recs.shape[0]),
        "strongSell": recs["strongSell"].values.tolist(),
        "sell": recs["sell"].values.tolist(),
        "hold": recs["hold"].values.tolist(),
        "buy": recs["buy"].values.tolist(),
        "strongBuy": recs["strongBuy"].values.tolist(),
    }


# retrieving (total revenue, net income) by period end date (quarterly and annually)
# yahoo removed "Total Revenue" from the endpoint used by yfinance, but still returns it here
# note: "Operating Revenue" is not a valid replacement (it's wrong for companies like V, PM, META)
def get_income_statements(ticker):
    response = YfData().get(
        f"https://query2.finance.yahoo.com/v10/finance/quoteSummary/{ticker}",
        params={"modules": "incomeStatementHistory,incomeStatementHistoryQuarterly"}
    )
    response.raise_for_status()
    data = response.json()["quoteSummary"]["result"][0]

    # yahoo uses 0 for missing values
    def _get_value(statement, field):
        return statement.get(field, {}).get("raw") or None

    def _get_statements(module):
        return {
            pd.Timestamp(statement["endDate"]["fmt"]): (
                _get_value(statement, "totalRevenue"), _get_value(statement, "netIncome")
            )
            for statement in data.get(module, {}).get("incomeStatementHistory", [])
        }

    return _get_statements("incomeStatementHistoryQuarterly"), _get_statements("incomeStatementHistory")


# retrieving asset revenue and net income (quarterly and annually), None if there is no data
def get_asset_financials(asset, n_labels=4):
    def _get_financials(financials_data, statements, is_quarterly=False):
        nan = float("nan")
        labels, revenues, net_income = [], [], []

        # each source can miss some periods (usually the latest one), so both are used
        dates = sorted(set(financials_data.columns) | set(statements), reverse=True)
        for date in dates[:n_labels]:
            yf_statement = financials_data[date] if date in financials_data.columns else {}
            revenue, income = statements.get(date, (None, None))
            if revenue is None:
                # gross profit + cost of revenue = total revenue
                revenue = yf_statement.get("Gross Profit", nan) + yf_statement.get("Cost Of Revenue", nan)
            if not pd.isna(yf_statement.get("Net Income", nan)):
                income = yf_statement["Net Income"]
            if pd.isna(revenue): continue
            labels.append(get_quarter_label(date) if is_quarterly else date.year)
            revenues.append(float(revenue))
            net_income.append(nan if income is None else float(income))

        if not labels:
            return None

        unit_divisor_dict = {"M": 1e6, "B": 1e9}
        unit = "M" if max(v for v in revenues + net_income if not pd.isna(v)) < 1e9 else "B"
        return {
            "labels": labels,
            "revenues": [round(r / unit_divisor_dict[unit], 1) for r in revenues],
            "net_income": [round(n / unit_divisor_dict[unit], 1) for n in net_income],
            "unit": unit
        }

    # retrieving asset financials data
    quarterly_statements, annual_statements = get_income_statements(asset.ticker)
    return (
        _get_financials(asset.quarterly_financials, quarterly_statements, is_quarterly=True),
        _get_financials(asset.financials, annual_statements)
    )


# retrieving earnings per share and estimate, None if there is no data
def get_earnings_per_share(esp_data, esp_estimate_data):
    if "epsActual" not in esp_data.columns or "epsEstimate" not in esp_data.columns or "avg" not in esp_estimate_data.columns:
        return None
    estimate_earnings = esp_data["epsEstimate"].values.tolist() + [float(esp_estimate_data.loc['+1q', 'avg'])]
    return {
        "labels": [get_quarter_label(l) for l in esp_data.index.tolist()] + [get_next_quarter_label()],
        "estimate": [round(e, 2) for e in estimate_earnings],
        "actual": esp_data["epsActual"].values.tolist() + [None],
    }

def get_asset_dividends(dividends_data, max_dividends=6):
    if dividends_data.empty:
        return None
    else:
        data = dividends_data.tolist()[-max_dividends:]
        labels = [ get_quarter_label(l) for l in dividends_data.index.tolist()[-max_dividends:]]
        return {
            "labels": labels,
            "values": data
        }


# companies with more than one share class: yahoo links their news to another ticker
# asset ticker: (ticker to search, ticker the news are linked to)
NEWS_TICKERS = {
    "GOOGL": ("GOOGL", "GOOGN"),
    "BRK-A": ("BRK-B", "BRK-B")
}

# news in the format used by the page
def format_news(news):
    resolutions = news.get("thumbnail", {}).get("resolutions", [])
    return {
        "title": news["title"],
        "publisher": news["publisher"],
        "link": news["link"],
        "thumbnail": min(resolutions, key=lambda r: r["width"])["url"] if resolutions else None,
        "timestamp": pd.Timestamp(news["providerPublishTime"], unit="s", tz="UTC").isoformat()
    }


# retrieving the latest news about a stock
# the endpoint used by yfinance for "asset.news" doesn't work anymore, the yahoo search still returns them
def get_asset_news(ticker, max_news=8):
    # the search is by text, so news not related to the ticker are discarded
    search_ticker, news_ticker = NEWS_TICKERS.get(ticker, (ticker, ticker))
    search_results = yf.Search(search_ticker, max_results=1, news_count=20).news
    related_news = [n for n in search_results if news_ticker in n.get("relatedTickers", [])]
    related_news.sort(key=lambda n: n["providerPublishTime"], reverse=True)
    return [format_news(n) for n in related_news[:max_news]]


# yahoo links the news about the foreign companies to their stock traded in the US (e.g. NSRGY for Nestlé),
# so it's searched by name: the names must be the same, so a company is never confused with a similar one
def get_foreign_stock_news(company_name):
    name = normalize_company_name(company_name)
    for quote in yf.Search(company_name, max_results=10, news_count=0).quotes:
        quote_name = normalize_company_name(quote.get("longname") or quote.get("shortname") or "")
        if quote.get("quoteType") == "EQUITY" and "." not in quote["symbol"] and quote_name == name:
            news = get_asset_news(quote["symbol"])
            if news:
                return news
    return []


# run a retrieval function, returning a default value if it fails
# (a missing piece of data should hide its own chart, not break the whole page)
# the error is added to the errors list
def get_or_default(retrieve, errors, default=None):
    try:
        return retrieve()
    except Exception as e:
        print(f"[YahooFinance] data not available: {e!r}")
        errors.append(e)
        return default


# retrieving asset info from yahoo finance
def get_asset_information(asset_id):

    # getting generic asset info
    asset = yf.Ticker(asset_id)
    asset_info = {"currency": asset.info["currency"], "price": {}}
    errors = []

    # getting asset price history
    asset_info["price"] = get_asset_price_from_yahoo(asset)
    #h_prices, h_volumes, price_labels, price_tooltips = get_asset_price_from_yahoo(asset)
    #asset_info["price"]["historical_prices"] = h_prices
    #asset_info["price"]["historical_volumes"] = h_volumes
    #asset_info["price"]["price_labels"] = price_labels
    #asset_info["price"]["price_tooltips"] = price_tooltips
    #asset_info["price"]["last_price"] = round(h_prices[-1], 2)
    #asset_info["price"]["price_change"] =  round((h_prices[-1] - h_prices[0])/h_prices[0] *100, 2)

    # getting asset analyst recommendations
    asset_info["analyst_recommendations"] = get_or_default(lambda: get_asset_analyst_recommendations(asset), errors)

    # getting revenue and net income
    quarterly_financials, annual_financials = get_or_default(lambda: get_asset_financials(asset), errors, (None, None))
    asset_info["quarterly_financials"] = quarterly_financials
    asset_info["annual_financials"] = annual_financials

    # getting earnings per share and estimate
    asset_info["earnings_per_share"] = get_or_default(
        lambda: get_earnings_per_share(asset.earnings_history, asset.get_earnings_estimate()),
        errors
    )

    # getting asset news
    asset_info["news"] = get_or_default(lambda: get_asset_news(asset_id), errors, [])
    if not asset_info["news"] and "." in asset_id:
        asset_info["news"] = get_or_default(lambda: get_foreign_stock_news(asset.info["longName"]), errors, [])

    # getting asset dividends
    asset_info["dividends"] = get_or_default(lambda: get_asset_dividends(asset.dividends), errors)

    # used to avoid caching incomplete data
    asset_info["has_errors"] = len(errors) > 0
    return sanitize_data(asset_info)