from urllib.parse import urlencode
from modules import YahooFinance
from modules import Commodities
from modules import CryptoPrices
from modules import Favorites
from modules import Accounts
from modules import Currencies
from modules.ProfileWindow import ProfileWindow
from modules import JustEtf
from modules import WebviewErrors
from modules import utils

CHART_PERIODS = ["1D", "1W", "1M", "6M", "1Y", "YTD", "MAX"]

class PortfolioAPI:

    def __init__(self):
        self.asset_information_dict = utils.load_asset_information()
        #private, otherwise pywebview would expose them to the pages
        self._account = Accounts.load_current_account()
        self._start_url = self._get_start_url()
        self._profile_window = ProfileWindow()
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

        if not get_price_only:
            self._account.set_last_asset(asset_id)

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

    #account info shown in the top bar and in the profile window
    def get_account(self):
        return {"name": self._account.data["name"], "picture": self._account.get_picture()}

    def open_profile(self):
        self._profile_window.open(self)

    #page chosen in the preferences, None if the first page must be left as it is
    def _get_start_url(self):
        start_page = self._account.data["preferences"]["start_page"]
        if start_page == "favorites":
            return "favorites.html"
        asset_id = self._account.data["last_asset"] if start_page == "last_asset" else start_page
        if not utils.get_asset_info_from_dict(asset_id, self.asset_information_dict):
            return None
        return f"asset_details.html?{urlencode({'asset_id': asset_id})}"

    #returned only to the first page opened, that is replaced by it
    def get_start_url(self):
        start_url, self._start_url = self._start_url, None
        return start_url

    def get_chart_period(self):
        return self._account.data["preferences"]["chart_period"]

    #everything shown in the profile window
    def get_profile(self):
        preferences = self._account.data["preferences"]
        #the start page can be one of the favorites (or the asset already chosen, if it's not a favorite anymore)
        asset_ids = list(self._account.data["favorites"])
        if preferences["start_page"] not in ("last_asset", "favorites", *asset_ids):
            asset_ids.append(preferences["start_page"])
        assets = [utils.get_asset_info_from_dict(asset_id, self.asset_information_dict) for asset_id in asset_ids]
        return {
            **self.get_account(),
            "preferences": preferences,
            "start_assets": [{"asset_id": asset["asset_id"], "asset_name": asset["asset_name"]} for asset in assets if asset],
            "chart_periods": CHART_PERIODS,
            "currencies": Currencies.CURRENCIES
        }

    def set_preference(self, name, value):
        is_valid = {
            "start_page": lambda: value in ("last_asset", "favorites") or utils.get_asset_info_from_dict(value, self.asset_information_dict),
            "chart_period": lambda: value in CHART_PERIODS,
            "currency": lambda: value is None or value in Currencies.CURRENCIES
        }
        if name not in is_valid or not is_valid[name]():
            raise ValueError(f"Preference not valid: {name} = {value}")
        self._account.set_preference(name, value)
        if name == "currency":
            self._profile_window.reload_main_window("favorites.html")

    #all the accounts, the one in use is marked
    def get_accounts(self):
        accounts = [Accounts.Account(account_id) for account_id in Accounts.get_account_ids()]
        return [{
            "account_id": account.account_id,
            "name": account.data["name"],
            "picture": account.get_picture(),
            "is_current": account.account_id == self._account.account_id
        } for account in accounts]

    def _use_account(self, account):
        self._account = account
        Accounts.save_current_account(account.account_id)
        self._profile_window.reload_main_window()

    def switch_account(self, account_id):
        if account_id in Accounts.get_account_ids():
            self._use_account(Accounts.Account(account_id))

    def create_account(self):
        self._use_account(Accounts.create_account())

    #delete the account in use and go to another one (a new empty one if it was the only one)
    def delete_account(self):
        deleted_account = self._account
        account_ids = [account_id for account_id in Accounts.get_account_ids() if account_id != deleted_account.account_id]
        new_account = Accounts.Account(account_ids[0]) if account_ids else Accounts.create_account()
        self._account = new_account     #so nothing is written to the deleted one
        deleted_account.delete()
        self._use_account(new_account)

    #both return the updated account, that is also updated in the main window
    def set_account_name(self, name):
        self._account.set_name(name)
        return self.update_account()

    def set_account_picture(self, picture):
        self._account.set_picture(picture)
        return self.update_account()

    def update_account(self):
        account = self.get_account()
        self._profile_window.show_account(account)
        return account

    def is_favorite(self, asset_id):
        return self._account.is_favorite(asset_id)

    def set_favorite(self, asset_id, is_favorite):
        self._account.set_favorite(asset_id, is_favorite)

    #assets shown in the favorites page (the prices are slower, so they are retrieved separately)
    def get_favorites(self):
        return [{**asset_info, "html_tags": self.get_html_tags(asset_info)} for asset_info in self.get_favorite_assets()]

    def get_favorites_prices(self):
        summaries = Favorites.get_summaries(self.get_favorite_assets())
        currency = self._account.data["preferences"]["currency"]
        if currency:
            summaries = {asset_id: self._convert_summary(summary, currency) for asset_id, summary in summaries.items()}
        return summaries

    #only the price is converted, the changes are still the ones of the asset in its own currency
    def _convert_summary(self, summary, currency):
        if not summary:
            return summary
        try:
            price = Currencies.convert(summary["last_price"], summary["currency"], currency)
            return utils.sanitize_data({**summary, "last_price": price, "currency": currency})
        except Exception as e:
            print(f"[Currencies] {summary['currency']} not converted to {currency}: {e!r}")
            return summary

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
