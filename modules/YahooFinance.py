
from modules.utils import *
import yfinance as yf
import pandas as pd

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
    asset_df['timestamp'] = asset_df.index.astype('int64').dropna()
    price_tooltips = asset_df.index.strftime('%b %d %Y %I:%M %p').tolist()
    if price_timeframe == 'YTD':
        current_year_first_day = int(pd.Timestamp(year=pd.Timestamp.now().year, month=1, day=1, tz='UTC').timestamp())
        asset_df = asset_df[asset_df["timestamp"] >= current_year_first_day]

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
        "last_price": round(historical_prices[-1], 2),
        "price_change": round((historical_prices[-1] - historical_prices[0]) / historical_prices[0] * 100, 2)
    }




    #return historical_prices, historical_volumes, price_labels, price_tooltips


# retrieving asset analyst recommendations
def get_asset_analyst_recommendations(asset):
    recs = asset.recommendations
    return {
        "labels": get_recent_months_labels(recs.shape[0]),
        "strongSell": recs["strongSell"].values.tolist(),
        "sell": recs["sell"].values.tolist(),
        "hold": recs["hold"].values.tolist(),
        "buy": recs["buy"].values.tolist(),
        "strongBuy": recs["strongBuy"].values.tolist(),
    }


# retrieving asset revenue and net income (quarterly and annually)
def get_asset_financials(asset, n_labels=4):
    def _get_financials(financials_data, is_quarterly=False):
        unit_divisor_dict = {"M": 1e6, "B": 1e9}
        labels = financials_data.loc["Total Revenue"].index.tolist()[:n_labels]
        labels = [get_quarter_label(ql) for ql in labels] if is_quarterly else [l.year for l in labels]
        revenues = financials_data.loc["Total Revenue"].tolist()[:n_labels]
        net_income = financials_data.loc["Net Income"].tolist()[:n_labels]
        unit = "M" if max(revenues + net_income) < 1e9 else "B"
        revenues = [round(r / unit_divisor_dict[unit], 1) for r in revenues]
        net_income = [round(r / unit_divisor_dict[unit], 1) for r in net_income]
        return {
            "labels": labels,
            "revenues": revenues,
            "net_income": net_income,
            "unit": unit
        }

    # retrieving asset financials data
    quarterly_financials = asset.quarterly_financials
    annually_financials = asset.financials
    return _get_financials(quarterly_financials, is_quarterly=True), _get_financials(annually_financials)


# retrieving earnings per share and estimate
def get_earnings_per_share(esp_data, esp_estimate_data):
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


# retrieve news data
def get_asset_news(news_data, max_news=4):
    res = []
    n_news_added = 0
    for n in news_data:
        try:
            title = n["content"]["title"],
            publisher = n["content"]["provider"]["displayName"]
            link = n["content"]["clickThroughUrl"]["url"]
            thumbnail = n["content"]["thumbnail"]["originalUrl"]
            timestamp = n["content"]["pubDate"]
            if not title or not publisher or not link or not thumbnail or not timestamp: continue
            res.append({
                "title": title,
                "publisher": publisher,
                "link": link,
                "thumbnail": thumbnail,
                "timestamp": timestamp
            })

            n_news_added +=1
            if n_news_added >= max_news: break
        except: pass
    return res


# retrieving asset info from yahoo finance
def get_asset_information(asset_id):

    # getting generic asset info
    asset = yf.Ticker(asset_id)
    asset_info = {"currency": asset.info["currency"], "price": {}}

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
    asset_info["analyst_recommendations"] = get_asset_analyst_recommendations(asset)
    quarterly_financials, annual_financials = get_asset_financials(asset)
    asset_info["quarterly_financials"] = quarterly_financials
    asset_info["annual_financials"] = annual_financials

    # getting earnings per share and estimate
    asset_info["earnings_per_share"] = get_earnings_per_share(asset.earnings_history, asset.get_earnings_estimate())

    # getting asset news
    #asset_info["news"] = get_asset_news(asset.news)
    asset_info["news"] = {}

    # getting asset dividends
    asset_info["dividends"] = get_asset_dividends(asset.dividends)
    return sanitize_data(asset_info)