import threading
import webview
import json


# screen that contains the center of the window (the first one if it's outside of all of them)
def get_screen(window):
    x, y = window.x + window.width // 2, window.y + window.height // 2
    for screen in webview.screens:
        if screen.x <= x < screen.x + screen.width and screen.y <= y < screen.y + screen.height:
            return screen
    return webview.screens[0]


# small window separated from the main one (e.g. profile or portfolio settings)
# context: what the window is about (e.g. the id of a portfolio), its page asks for it when it's loaded
class SettingsWindow:

    def __init__(self, url, width, height):
        self.url = url
        self.width = width
        self.height = height
        self.context = None
        self.window = None
        self.lock = threading.Lock()

    # open the window, or bring it to the front if it's already open (its page is loaded again if the context is different)
    def open(self, api, title, context=None):
        with self.lock:
            is_changed, self.context = context != self.context, context
            if self.window:
                self.window.restore()     #it could be minimized
                self.window.show()
                if is_changed:
                    self.window.set_title(title)
                    self.window.run_js("location.reload()")
                return
            main_window = webview.windows[0]
            self.window = webview.create_window(
                title=title,
                url=self.url,
                width=self.width,
                height=self.height,
                screen=get_screen(main_window),     #the window is centered only if the screen is given
                resizable=False,
                background_color="#121214",
                js_api=api
            )
            self.window.events.closed += self._on_closed
            main_window.events.closed += self.close     #the app must not stay open with only this window

    def _on_closed(self):
        self.window = None

    def close(self):
        window = self.window
        if window:
            window.destroy()

    # close it a moment later: used by the methods called by its page, that is still waiting for their answer
    def close_later(self):
        threading.Timer(0.1, self.close).start()


# the main window is always the first one created
def run_in_main_window(script):
    if webview.windows:
        webview.windows[0].run_js(script)


# update name and picture in the top bar of the main window
def show_account(account):
    run_in_main_window(f"if (typeof show_account === 'function') show_account({json.dumps(account)})")


# update the portfolios in the main window, if their page is open (with_details: also value, chart and assets)
def refresh_portfolios(with_details=False):
    run_in_main_window(f"window.refresh_portfolios?.({json.dumps(with_details)})")


# show a portfolio in the main window, if their page is open
def open_portfolio(portfolio_id):
    run_in_main_window(f"window.open_portfolio?.({json.dumps(portfolio_id)})")


# show again the page of the main window with the new data (only if it's the given one)
def reload_main_window(page=""):
    run_in_main_window(f"if (location.pathname.endsWith({json.dumps(page)})) location.reload()")
