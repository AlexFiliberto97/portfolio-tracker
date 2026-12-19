
from modules import YahooFinance
from modules import Commodities
from modules import CryptoPrices
from modules import JustEtf
from modules import utils

class PortfolioAPI:

    def __init__(self):
        self.asset_information_dict = utils.load_asset_information()

    #get asset information
    def get_asset_information(
            self,
            asset_id,
            get_price_only=False,
            price_timeframe="YTD"
    ):

        #getting base asset info
        asset_info = utils.get_asset_info_from_dict(asset_id, self.asset_information_dict)

        #checking if there is a record in the cache
        asset_cache = utils.get_asset_info_from_cache(asset_id)

        # the cache contains everything but the prices of the other timeframes
        if asset_cache and price_timeframe == "YTD":
            #the links are updated because some stocks could have been added after the asset was cached
            self.link_holdings(asset_cache.get("top_holdings", []))
            return asset_cache

        # stock asset handling
        if asset_info["asset_type"] == "stock":
            if get_price_only:
                res = YahooFinance.get_asset_price_from_yahoo(asset_id, price_timeframe)
                return {"price": res}
            res = YahooFinance.get_asset_information(asset_id)

        # crypto asset handling
        elif asset_info["asset_type"] == "crypto":
            if get_price_only:
                res = CryptoPrices.get_asset_price_from_binance(asset_id, price_timeframe)
                return {"price": res}
            res = CryptoPrices.get_asset_information(asset_id, asset_info["cmc_id"])

        # etf asset handling
        elif asset_info["asset_type"] == "etf":
            if get_price_only:
                res = JustEtf.get_asset_price_from_yahoo(asset_info["asset_ticker"], price_timeframe)
                return {"price": res}
            res = JustEtf.get_asset_information(asset_id, asset_info["asset_ticker"])
            self.link_holdings(res["top_holdings"])

        # commodity asset handling
        elif asset_info["asset_type"] == "commodity":
            if get_price_only:
                res = YahooFinance.get_asset_price_from_yahoo(asset_id, price_timeframe)
                return {"price": res}
            res = Commodities.get_commodity_information(asset_info)

        # add asset basic info
        res["asset_id"] = asset_info["asset_id"]
        res["asset_type"] = asset_info["asset_type"]
        res["asset_thumbnail"] = asset_info["asset_thumbnail"]
        res["asset_name"] = asset_info["asset_name"]
        res["asset_ticker"] = asset_info["asset_ticker"]

        #asset tags (in html format)
        html_tags = []
        for tag in self.asset_information_dict["tags"]:
            if tag["tag_id"] in asset_info["asset_tags"]:
                html_tags.append(f"<span class='tag'><img src='{tag["tag_icon"]}'>{tag["tag_text"]}</span>")
        res["html_tags"] = html_tags

        #writing asset info to the cache (not if something failed, so it's retrieved again next time)
        if not res.pop("has_errors", False):
            utils.put_asset_info_to_cache(asset_id, res)
        return res

    #add icon and id (used for the link) to the holdings tracked by the app
    def link_holdings(self, holdings):
        if not holdings:
            return
        names = [holding["name"] for holding in holdings]
        stocks = utils.find_stocks_by_company_name(names, self.asset_information_dict)
        for holding in holdings:
            stock = stocks.get(holding["name"])
            holding["asset_id"] = stock["asset_id"] if stock else None
            holding["asset_thumbnail"] = stock["asset_thumbnail"] if stock else None

    #get full list of available assets
    def get_full_asset_list(self):
        return self.asset_information_dict["assets"]












    '''def retrieve_asset_information(self, asset_id):
        for asset in self.asset_information_dict["assets"]:
            if asset["asset_id"] == asset_id:
                return asset
        return {}

    def get_tags_in_html(self, tag_ids):
        html_tags = []
        for tag in self.asset_information_dict["tags"]:
            if tag["tag_id"] in tag_ids:
                html_tags.append(f"<span class='tag'><img src='{tag["tag_icon"]}'>{tag["tag_text"]}</span>")
        return html_tags

    def get_full_asset_list(self):
        return self.asset_information_dict["assets"]

    def get_asset_price_history(self, asset_id, timeframe):
        return prices.get_asset_price_history_from_yahoo(asset_id, timeframe)

    def diopecorone(self, ticker):
        return prices.get_asset_information_from_yahoo(ticker)'''
