
from modules.PortfolioAPI import PortfolioAPI
import webview

if __name__ == "__main__":

    api = PortfolioAPI()
    webview.create_window(
        title='portfolio tracker',
        url="frontend/asset_details.html?asset_id=BTCUSDT",
        width=1280,
        height=720,
        resizable=False,
        js_api = api
    )

    webview.start(debug=False)

