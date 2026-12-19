
from modules.PortfolioAPI import PortfolioAPI
import webview

if __name__ == "__main__":

    api = PortfolioAPI()
    webview.create_window(
        title='portfolio tracker',
        url="frontend/asset_details.html?asset_id=IE00BK5BQT80",
        width=1280,
        height=720,
        screen=webview.screens[0],     #the window is centered only if the screen is given
        resizable=False,
        js_api = api
    )

    webview.start(debug=False)