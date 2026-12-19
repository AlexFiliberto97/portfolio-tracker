
from modules import YahooFinance
from modules import Commodities
from modules import CryptoPrices
from modules import Favorites
from modules.Accounts import Account
from modules import JustEtf
from modules import WebviewErrors
from modules import utils

class PortfolioAPI:

    def __init__(self):
        self.asset_information_dict = utils.load_asset_information()
        #private, otherwise pywebview would expose it to the pages
        self._account = Account()
        WebviewErrors.ignore_page_left_errors()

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
        res["html_tags"] = self.get_html_tags(asset_info)

        #writing asset info to the cache (not if something failed, so it's retrieved again next time)
        if not res.pop("has_errors", False):
            utils.put_asset_info_to_cache(asset_id, res)
        return res

    #delete the saved data of a page, so they are retrieved again: an asset or (without asset_id) the favorites
    def clear_saved_data(self, asset_id=None):
        if asset_id:
            utils.delete_asset_info_from_cache(asset_id)
        else:
            Favorites.prices_cache.clear()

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

    #tags of an asset in html format
    def get_html_tags(self, asset_info):
        return [
            f"<span class='tag'><img src='{tag["tag_icon"]}'>{tag["tag_text"]}</span>"
            for tag in self.asset_information_dict["tags"] if tag["tag_id"] in asset_info["asset_tags"]
        ]

    #base info of the favorite assets (the ones no longer in the app are skipped)
    def get_favorite_assets(self):
        assets = [utils.get_asset_info_from_dict(asset_id, self.asset_information_dict) for asset_id in self._account.data["favorites"]]
        return [asset_info for asset_info in assets if asset_info]

    #account info shown in the top bar
    def get_account(self):
        return {"name": self._account.data["name"], "picture": self._account.get_picture()}

    def is_favorite(self, asset_id):
        return self._account.is_favorite(asset_id)

    def set_favorite(self, asset_id, is_favorite):
        self._account.set_favorite(asset_id, is_favorite)

    #assets shown in the favorites page (the prices are slower, so they are retrieved separately)
    def get_favorites(self):
        return [{**asset_info, "html_tags": self.get_html_tags(asset_info)} for asset_info in self.get_favorite_assets()]

    def get_favorites_prices(self):
        return Favorites.get_summaries(self.get_favorite_assets())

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
