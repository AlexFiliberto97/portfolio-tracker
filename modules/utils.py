
from dateutil.relativedelta import relativedelta
from datetime import datetime
import pandas as pd
import requests
import unicodedata
import threading
import calendar
import math
import os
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
ASSET_CLASSES = ["commodity", "etf", "crypto", "stock"]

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
    "the", "and", "incorporated", "corporation", "company", "companies", "limited", "plc", "nv", "sa", "ag", "se",
    "holding", "holdings", "group", "technologies", "international", "kgaa", "spa", "ab", "asa", "oyj", "as", "sca"
}

# legal forms and other words written in more than one way
LEGAL_FORMS = {
    "inc": "incorporated", "corp": "corporation", "co": "company", "ltd": "limited", "aktiengesellschaft": "ag",
    "societe anonyme": "sa", "societe europeenne": "se", "societe en commandite par actions": "sca", "publ": "",
    "intl": "international", "cos": "companies", "svc": "service"
}

# e.g. "Alphabet, Inc. A" and "Alphabet Inc. Class A" -> "alphabet" ("alphabet incorporated" if the suffixes are kept)
def normalize_company_name(name, keep_suffixes=False):
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()     #e.g. "Nestlé" -> "Nestle"
    name = re.sub(r"\s+((Class|Series) [A-Z]|Pref|[ABC])\b.*$", "", name.strip()).lower()     #share class
    name = re.sub(r"^l'|\s*/us$", "", name)     #e.g. "L'Air Liquide" and "United Parcel Svc /US"
    name = name.replace(".com", " ").replace("'", "").replace(".", "").replace("a/s", "as")
    name = " ".join(re.sub(r"[^a-z0-9]+", " ", name).split())
    for form, replacement in LEGAL_FORMS.items():
        name = re.sub(rf"\b{form}\b", replacement, name)
    return " ".join(word for word in name.split() if keep_suffixes or word not in COMPANY_SUFFIXES)

# find the tracked stock of each company: {company name: asset info}, the companies that are not tracked are missing
# (the names must be the same, so a company is never confused with a similar one)
def find_stocks_by_company_name(company_names, asset_info_dict):
    full_names, short_names, tickers = {}, {}, {}
    for asset_info in asset_info_dict["assets"]:
        if asset_info["asset_type"] == "stock":
            #a company can have more than one stock (e.g. share classes): the first one is used
            full_names.setdefault(normalize_company_name(asset_info["asset_name"], keep_suffixes=True), asset_info)
            short_names.setdefault(normalize_company_name(asset_info["asset_name"]), asset_info)
            tickers.setdefault(asset_info["asset_ticker"], asset_info)
    short_names.pop("", None)     #names made only of ignored words

    #the legal form is needed for the companies with the same name (e.g. Merck & Co. and Merck KGaA)
    #sometimes the ticker is used as name (e.g. AMD)
    matches = {
        name: full_names.get(normalize_company_name(name, keep_suffixes=True))
              or short_names.get(normalize_company_name(name)) or tickers.get(name)
        for name in company_names
    }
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

CACHE_PATH = "data/cache.json"

# the cache is only a copy of the data, so if it's missing or not readable it starts again from scratch
def load_cache():
    try:
        return load_json(CACHE_PATH)
    except (OSError, json.JSONDecodeError):
        return {}

# the cache is written to another file that then replaces it, so it's never read while it's incomplete
def save_cache(cache):
    temporary_path = f"{CACHE_PATH}.{os.getpid()}-{threading.get_ident()}.tmp"
    with open(temporary_path, "w", encoding="utf-8") as file:
        json.dump(cache, file)
    try:
        os.replace(temporary_path, CACHE_PATH)
    except PermissionError:     #someone else is using it: this data will be cached next time
        os.remove(temporary_path)

# retrieve asset info from cache
def get_asset_info_from_cache(asset_id):
    cache = load_cache()
    if asset_id in cache.keys():
        asset_info = cache[asset_id]
        current_timestamp = int(time.time())
        if asset_info["expiration_timestamp"] >= current_timestamp:
            return asset_info
        else:
            # remove element from the cache
            del cache[asset_id]
            save_cache(cache)
    return None

# remove an asset from the cache
def delete_asset_info_from_cache(asset_id):
    cache = load_cache()
    if cache.pop(asset_id, None):
        save_cache(cache)

# write an asset_info into the cache
def put_asset_info_to_cache(asset_id, asset_info):
    cache = load_cache()
    expiration_timestamp = int(time.time() + 7200)
    cache[asset_id] = asset_info
    cache[asset_id]["expiration_timestamp"] = expiration_timestamp
    save_cache(cache)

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