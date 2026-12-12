
import justetf_scraping
import yfinance as yf
import pandas as pd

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
    asset_df['timestamp'] = asset_df.index.astype('int64').dropna()
    price_tooltips = asset_df.index.strftime('%b %d %Y %I:%M %p').tolist()
    if price_timeframe == 'YTD':
        current_year_first_day = int(
            pd.Timestamp(year=pd.Timestamp.now().year, month=1, day=1, tz='UTC').timestamp())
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

    asset_overview = justetf_scraping.get_etf_overview(asset_id)
    asset_info = {
        "tracked_index": asset_overview["index"],
        "ter": asset_overview["ter"],
        "distribution_policy": asset_overview["distribution_policy"],
        "inception_date": asset_overview["inception_date"],
        "countries": asset_overview["countries"],
        "sectors": asset_overview["sectors"],
        "top_holdings": asset_overview["top_holdings"],
    }

    #get reference currency
    asset = yf.Ticker(asset_ticker)
    if asset_ticker.lower().endswith(('.mi', '.de', '.pa', '.ams', '.mc')):
        asset_info["currency"] = "EUR"
    else:
        asset_info["currency"] = asset["currency"]

    #get asset price
    asset_info["price"] = get_asset_price_from_yahoo(asset)
    return asset_info
