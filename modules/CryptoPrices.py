
from modules.utils import *
import yfinance as yf
import pandas as pd
import numpy as np
import requests
import os


#reads the CoinMarketCap API key from the CMC_API_KEY env variable or from the .env file in the project root
def _load_cmc_api_key():

    key = os.environ.get("CMC_API_KEY")
    if key:
        return key

    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
    if os.path.exists(env_path):
        with open(env_path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line.startswith("CMC_API_KEY="):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")

    return None


CMC_API_KEY = _load_cmc_api_key()

#todo: rework
def generate_bitcoin_rainbow_chart():

    btc = yf.download('BTC-USD', start='2014-09-17', progress=False)
    if btc.empty:
        return None

    if isinstance(btc.columns, pd.MultiIndex):
        close_series = btc['Close'].iloc[:, 0]
    else:
        close_series = btc['Close']

    df = pd.DataFrame({'Close': close_series}).dropna()
    genesis_date = pd.to_datetime('2009-01-03')
    df['days'] = (df.index - genesis_date).days
    x = df['days'].values
    y = df['Close'].values
    log_x = np.log10(x)
    log_y = np.log10(y)
    coeffs = np.polyfit(log_x, log_y, 1)
    a, b = coeffs
    central_log_vals = a * log_x + b
    df['central_curve'] = 10 ** central_log_vals
    residuals = log_y - central_log_vals
    std_dev = np.std(residuals)
    multipliers = [-1.5, -1.0, -0.5, 0.0, 0.5, 1.0, 1.5, 2.0, 2.5]
    rainbow_bands = {}
    for i, m in enumerate(multipliers):
        band_log_vals = central_log_vals + (m * std_dev)
        rainbow_bands[f'band_{i + 1}'] = (10 ** band_log_vals).tolist()

    return{
        "dates": df.index.strftime('%Y').tolist(),
        "actual_price": y.tolist(),
        "central_curve": df['central_curve'].tolist(),
        "bands": rainbow_bands
    }

####################################################################################################################

#get crypto asset price from Binance
def get_asset_price_from_binance(symbol, price_timeframe="YTD", reference_currency="USD"):
    timeframes_dict = {
        "1D": {'interval': '5m', 'limit': 288},
        "1W": {'interval': '15m', 'limit': 672},
        '1M': {'interval': '1h', 'limit': 720},
        '6M': {'interval': '1d', 'limit': 180},
        '1Y': {'interval': '1d', 'limit': 365},
        'YTD': {'interval': '1d', 'use_start_year': True},
        'MAX': {'interval': '1w', 'limit': 1000}
    }

    cfg = timeframes_dict.get(price_timeframe, {'interval': '1d', 'limit': 100})
    url = "https://api.binance.com/api/v3/klines"
    params = {
        "symbol": symbol.upper(),
        "interval": cfg['interval']
    }

    if cfg.get('use_start_year'):
        current_year = pd.Timestamp.now(tz='UTC').year
        start_of_year_ms = int(pd.Timestamp(year=current_year, month=1, day=1, tz='UTC').timestamp() * 1000)
        params["startTime"] = start_of_year_ms
        params["limit"] = 1000
    else:
        params["limit"] = cfg['limit']

    response = requests.get(url, params=params)
    data = response.json()
    if not isinstance(data, list) or len(data) == 0:
        return [], [], [], []

    df = pd.DataFrame(data, columns=[
        'open_time', 'Open', 'High', 'Low', 'Close', 'Volume',
        'close_time', 'quote_asset_volume', 'num_trades',
        'taker_buy_base', 'taker_buy_quote', 'ignore'
    ])

    df['Close'] = df['Close'].astype(float)
    df['Volume'] = df['Volume'].astype(float)
    df.index = pd.to_datetime(df['open_time'], unit='ms', utc=True)
    df['timestamp'] = df.index.astype('int64') // 10 ** 9
    price_tooltips = df.index.strftime('%b %d %Y %I:%M %p').tolist()

    if price_timeframe == '1D':
        price_labels = df.index.strftime('%H:%M %p').tolist()
    elif price_timeframe == '1W':
        price_labels = df.index.strftime('%a %H:%M %p').tolist()
    elif price_timeframe in ["1M", "6M", "1Y", "YTD"]:
        price_labels = df.index.strftime('%b %d').tolist()
    else:
        price_labels = df.index.strftime('%b %Y').tolist()

    #historical_prices = prices_currency_conversion(df["Close"].values.tolist(), "USD", reference_currency)
    historical_prices = df["Close"].values.tolist()
    historical_volumes = df["Volume"].values.tolist()
    return {
        "historical_prices": historical_prices,
        "historical_volumes": historical_volumes,
        "price_labels": price_labels,
        "price_tooltips": price_tooltips,
        #very small prices are not rounded (e.g. 0.0000042)
        "last_price": round(historical_prices[-1], 2) if historical_prices[-1] >= 1 else historical_prices[-1],
        "price_change": round((historical_prices[-1] - historical_prices[0]) / historical_prices[0] * 100, 2)
    }

#get supply info for a given crypto
def get_supply_info_from_coinmarketcap(asset_name, symbol):

    #find all occurrences of a give substring todo: maybe not needed
    def find_all(html_source, string_to_find): return [m.start() for m in re.finditer(re.escape(string_to_find), html_source)]

    #getting the page source code
    asset_name = asset_name.replace(" ", "-")
    headers = {"Accepts": "application/json", "X-CMC_PRO_API_KEY": CMC_API_KEY}
    html_source = requests.get(f"https://coinmarketcap.com/currencies/{asset_name}/", headers=headers)
    html_source =html_source.text

    allowed_characters = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", " ", ".", "M", "B", "T"]
    supply_denominations = ["Total supply", "Max. supply", "Circulating supply"]
    res = {}

    #find supply infos
    for s in supply_denominations:
        if s == "Max. supply" and "∞" in html_source:
            res[s] = "∞"
            continue

        r = ""
        for ind in find_all(html_source, s):
            end_string_index = html_source[ind:].find(symbol.upper())
            if end_string_index != -1:
                for c in html_source[ind:ind + end_string_index][::-1]:
                    if c not in allowed_characters:
                        break
                    r += c
                break
        res[s] = r[::-1].strip()

    return {
        "total_supply": res["Total supply"],
        "max_supply": res["Max. supply"],
        "circulating_supply": res["Circulating supply"]
    }

#get news for a given crypto
def get_asset_news(asset_id, max_news=8):
    news_data = requests.get(
        "https://api.coinmarketcap.com/content/v3/news",
        params={"coins": asset_id, "page": 1, "size": max_news, "language": "en"}
    )
    news_json = news_data.json()
    res = []
    for news in news_json["data"]:
        res.append({
            "title": news["meta"]["title"],
            "publisher": news["meta"]["sourceName"],
            "link": news["meta"]["sourceUrl"],
            "thumbnail": news.get("cover"),
            "timestamp": news["createdAt"]
        })
    return res


#get general asset info from coinmarketcap
def get_asset_info_from_coinmarketcap(symbol):

    #retrieving asset info
    parameters = {'symbol': symbol.upper()}
    headers = {'Accepts': 'application/json', 'X-CMC_PRO_API_KEY': CMC_API_KEY}
    response = requests.get(
        "https://pro-api.coinmarketcap.com/v2/cryptocurrency/info",
        params=parameters,
        headers=headers
    )

    data = response.json()
    date_launched = None
    if "date_launched" in data["data"][symbol][0]:
        date_launched = data["data"][symbol][0]["date_launched"]

    #readable tags, without the investment funds holding the crypto (e.g. "Pantera Capital Portfolio")
    tags = [tag.strip() for tag in data["data"][symbol][0]["tag-names"] or []]
    tags = [tag for tag in tags if not tag.endswith("Portfolio")]

    return {
        "id": data["data"][symbol][0]["id"],
        "website": data["data"][symbol][0]["urls"]["website"][0],
        "date_launched": date_launched,
        "tags": tags
    }

#get the website of each yield provider (by provider id), without the CoinMarketCap referral parameters
def get_yield_provider_links(asset_id):
    try:
        res = requests.get(
            "https://api.coinmarketcap.com/data-api/v3/earn/w/list",
            params={"cryptoId": asset_id, "page": 1, "size": 100}
        )
        return {
            e["provider"]["id"]: e["provider"]["link"].split("?")[0]
            for e in res.json()["data"]["earnList"] if e["provider"].get("link")
        }
    except Exception as e:
        print(f"[CryptoPrices] yield provider links not available: {e!r}")
        return {}

#get asset yield providers
def get_asset_yield(asset_id):
    res = requests.get(f"https://api.coinmarketcap.com/data-api/v3.1/earn/query?crypto={str(asset_id)}&ecosystem=all&page=1&size=10&type=all")
    yield_providers = res.json()
    provider_links = get_yield_provider_links(asset_id)
    res = []
    for yld in yield_providers["data"]["providerList"]:
        provider_name = yld["provider"]["name"]
        net_apy = yld["netApy"]
        provider_icon = f"https://s2.coinmarketcap.com/static/img/earn-provider/64x64/{yld["provider"]["id"]}.png"
        ecosystem = ", ".join(sorted(set([n["ecosystem"].split("(")[0].strip() for n in yld["items"]])))
        type_name = ", ".join(sorted(set([n["typeName"].split("(")[0].strip() for n in yld["items"]])))
        if len(net_apy) == 1:
            net_apy = f"{str(round(net_apy[0], 2))}%"
        else:
            net_apy = f"{str(round(min(net_apy), 2))}%-{str(round(max(net_apy), 2))}%"

        res.append({
            "name": provider_name,
            "icon": provider_icon,
            "link": provider_links.get(yld["provider"]["id"]),
            "type": type_name,
            "market": ecosystem,
            "apy": net_apy
        })
    return res

#position of each asset in the dominance data of CoinMarketCap
DOMINANCE_INDEX = {"BTCUSDT": 0, "ETHUSDT": 1}

#get the dominance of bitcoin or ethereum (% of the total crypto market cap), one value per week
#returns None if it's not available, so only its chart is hidden
def get_dominance(asset_id):
    try:
        res = requests.get(
            "https://api.coinmarketcap.com/data-api/v3/global-metrics/dominance/chart",
            params={"range": "all"}
        )
        index = DOMINANCE_INDEX[asset_id]
        points = [(int(p["timestamp"]), round(float(p["dominance"][index]), 2)) for p in res.json()["data"]["points"]]
        points = [p for p in points if p[1] > 0]     #ethereum is 0 until its launch
        return {
            "dates": [pd.Timestamp(timestamp, unit="s").strftime("%Y-%m-%d") for timestamp, _ in points],
            "values": [value for _, value in points]
        }
    except Exception as e:
        print(f"[CryptoPrices] {asset_id} dominance not available: {e!r}")
        return None

#get the price of ethereum in bitcoin, one value per week since 2017
#returns None if it's not available, so only its chart is hidden
def get_eth_btc_ratio():
    try:
        res = requests.get(
            "https://api.binance.com/api/v3/klines",
            params={"symbol": "ETHBTC", "interval": "1w", "limit": 1000}
        )
        weeks = res.json()
        return {
            "dates": [pd.Timestamp(week[0], unit="ms").strftime("%Y-%m-%d") for week in weeks],     #opening day
            "values": [float(week[4]) for week in weeks]                                            #closing price
        }
    except Exception as e:
        print(f"[CryptoPrices] ETH/BTC not available: {e!r}")
        return None

#get the social insights of the last 24h: mindshare, sentiment and top influencers
#returns None if they can't be retrieved and {} if CoinMarketCap doesn't have them for this crypto
def get_social_insights(asset_id, max_influencers=3):
    try:
        res = requests.post(
            "https://api.coinmarketcap.com/gravity/v3.1/socials/crypto/detail",
            json={"cryptoId": asset_id, "queryChartData": False, "range": "24h", "type": "sentiment"}
        )
        data = res.json()["data"]
        detail = next((d for d in data.get("detail") or [] if d["range"] == "24h"), None)
        if detail is None or detail.get("mindshareDisplay") is None or detail.get("sentiment") is None:
            return {}

        influencers = []
        for user in ((data.get("topInfluencers") or {}).get("list") or [])[:max_influencers]:
            stats = next((s for s in user.get("socialInfoList") or [] if s["range"] == "24h"), {})
            influencers.append({
                "name": user.get("nickname") or user["handle"],
                "link": f"https://coinmarketcap.com/community/profile/{user['handle']}/",
                "avatar": (user.get("avatar") or {}).get("url"),
                "sentiment": float(stats["sentiment"]) if stats.get("sentiment") is not None else None
            })

        top_percent = (detail.get("mindshareDisplayTopPercent") or {}).get("topPercent")
        return {
            "mindshare": float(detail["mindshareDisplay"]),
            "mindshare_change": float(detail.get("mindshareDisplayChange") or 0),
            "top_percent": round(float(top_percent)) if top_percent is not None else None,
            "sentiment": float(detail["sentiment"]),
            "influencers": influencers
        }
    except Exception as e:
        print(f"[CryptoPrices] social insights not available: {e!r}")
        return None

# retrieving asset info from CoinMarketCap
def get_asset_information(asset_id, asset_name, asset_symbol):

    # generic asset info
    asset_info = {"currency": "USD", "price": {}}

    #getting extra asset info
    extra_info = get_asset_info_from_coinmarketcap(asset_symbol)
    asset_info["website"] = extra_info["website"]
    asset_info["date_launched"] = extra_info["date_launched"]
    asset_info["tags"] = extra_info["tags"]

    #getting asset price history
    asset_info["price"] = get_asset_price_from_binance(asset_id)

    #getting asset supply info
    asset_info["supply"] = get_supply_info_from_coinmarketcap(asset_name, asset_symbol)

    # getting asset news
    asset_info["news"] = get_asset_news(extra_info["id"])

    #getting asset yield
    asset_info["yield"] = get_asset_yield(extra_info["id"])

    #extra charts: rainbow (bitcoin only), ETH/BTC (ethereum only), dominance (both)
    #and social insights (all the other cryptos)
    #has_errors is used to avoid caching incomplete data
    asset_info["rainbow"] = None
    asset_info["eth_btc"] = None
    asset_info["dominance"] = None
    asset_info["social"] = None
    if asset_id == "BTCUSDT":
        asset_info["rainbow"] = generate_bitcoin_rainbow_chart()
        asset_info["dominance"] = get_dominance(asset_id)
        asset_info["has_errors"] = asset_info["dominance"] is None
    elif asset_id == "ETHUSDT":
        asset_info["eth_btc"] = get_eth_btc_ratio()
        asset_info["dominance"] = get_dominance(asset_id)
        asset_info["has_errors"] = asset_info["eth_btc"] is None or asset_info["dominance"] is None
    else:
        asset_info["social"] = get_social_insights(extra_info["id"])
        asset_info["has_errors"] = asset_info["social"] is None

    return asset_info
