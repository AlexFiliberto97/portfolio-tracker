
from dateutil.relativedelta import relativedelta
from datetime import datetime
import pandas as pd
import requests
import calendar
import math
import time
import json
import re

#get recent n months labels
def get_recent_months_labels(n):
    now = datetime.now()
    labels = []
    for i in range(n - 1, -1, -1):
        year = now.year
        month = now.month - i
        while month <= 0:
            month += 12
            year -= 1
        labels.append(calendar.month_abbr[month])
    return labels

#get quarter label of given date
def get_quarter_label(date_obj):
    quarter = (date_obj.month - 1) // 3 + 1
    year_short = str(date_obj.year)[-2:]
    return f"Q{quarter} {year_short}"

#get label for next quarter
def get_next_quarter_label():
    return get_quarter_label(datetime.now() +relativedelta(months=1))

# asset classes, each one with its own file (data/asset_information_<class>.json)
# the order is the one used in the search results
ASSET_CLASSES = ["etf", "crypto", "stock"]

def load_json(path):
    with open(path, "r", encoding="utf-8") as file:
        return json.load(file)

# load the assets of every class and the tags (shared by all the classes)
def load_asset_information():
    assets = []
    for asset_class in ASSET_CLASSES:
        assets += load_json(f"data/asset_information_{asset_class}.json")
    return {"assets": assets, "tags": load_json("data/asset_tags.json")}

# get asset info by asset_id from asset_info_dict
def get_asset_info_from_dict(asset_id, asset_info_dict):
    for asset_info in asset_info_dict["assets"]:
        if asset_info["asset_id"] == asset_id:
            return asset_info
    return None

# words ignored when comparing the names of two companies
COMPANY_SUFFIXES = {
    "the", "and", "inc", "incorporated", "corp", "corporation", "co", "company", "companies", "ltd", "limited", "plc",
    "nv", "sa", "ag", "se", "holding", "holdings", "group", "technologies", "international"
}

# e.g. "Alphabet, Inc. A" and "Alphabet Inc." -> "alphabet"
def normalize_company_name(name):
    name = re.sub(r"\s+[ABC]$", "", name.strip()).lower()     #share class
    name = name.replace(".com", " ").replace("'", "").replace(".", "")
    words = re.sub(r"[^a-z0-9]+", " ", name).split()
    return " ".join(word for word in words if word not in COMPANY_SUFFIXES)

# find the tracked stock of each company: {company name: asset info}, the companies that are not tracked are missing
# (the names must be the same, so a company is never confused with a similar one)
def find_stocks_by_company_name(company_names, asset_info_dict):
    stocks = {}
    for asset_info in asset_info_dict["assets"]:
        if asset_info["asset_type"] == "stock":
            stocks[normalize_company_name(asset_info["asset_name"])] = asset_info
            stocks[asset_info["asset_ticker"]] = asset_info     #sometimes the ticker is used as name (e.g. AMD)
    matches = {name: stocks.get(name) or stocks.get(normalize_company_name(name)) for name in company_names}
    return {name: stock for name, stock in matches.items() if stock}

#sanitize data removing
def sanitize_data(data):
    if isinstance(data, dict):
        return {k: sanitize_data(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [sanitize_data(v) for v in data]
    elif isinstance(data, (float, int)):
        if math.isnan(data) or math.isinf(data):
            return None
        return data
    elif pd.isna(data):
        return None
    return data

# retrieve asset info from cache
def get_asset_info_from_cache(asset_id):
    cache = json.load(open("data/cache.json", "r"))
    if asset_id in cache.keys():
        asset_info = cache[asset_id]
        current_timestamp = int(time.time())
        if asset_info["expiration_timestamp"] >= current_timestamp:
            return asset_info
        else:
            # remove element from the cache
            del cache[asset_id]
            json.dump(cache, open("data/cache.json", "w"))
    return None

# write an asset_info into the cache
def put_asset_info_to_cache(asset_id, asset_info):
    cache = json.load(open("data/cache.json", "r"))
    expiration_timestamp = int(time.time() + 7200)
    cache[asset_id] = asset_info
    cache[asset_id]["expiration_timestamp"] = expiration_timestamp
    json.dump(cache, open("data/cache.json", "w"))

#get the currency conversion rates dict
#def get_currency_conversion_rates():
#    conversion_rates = get_asset_info_from_cache("conversion_rates")
#    if conversion_rates:
#        return conversion_rates
#    response = requests.get("https://open.er-api.com/v6/latest/USD")
#    data = response.json()
#    put_asset_info_to_cache("conversion_rates", data["rates"])
#    return data["rates"]

#convert some prices (list) from a given base currency to a destination currency
#def prices_currency_conversion(original_prices, base_currency, destination_currency):
#    base_currency = base_currency.upper()
#    destination_currency = destination_currency.upper()
#    if base_currency != destination_currency:
#        currency_conversion_rates = get_currency_conversion_rates()
#        conversion_rate = currency_conversion_rates[base_currency] / currency_conversion_rates[destination_currency]
#        return [p * conversion_rate for p in original_prices]
#    return original_prices