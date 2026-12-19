import threading
import webview
import json

# small window with the profile settings, separated from the main one
PROFILE_URL = "frontend/profile.html"
PROFILE_SIZE = 400


# screen that contains the center of the window (the first one if it's outside of all of them)
def get_screen(window):
    x, y = window.x + window.width // 2, window.y + window.height // 2
    for screen in webview.screens:
        if screen.x <= x < screen.x + screen.width and screen.y <= y < screen.y + screen.height:
            return screen
    return webview.screens[0]


class ProfileWindow:

    def __init__(self):
        self.window = None
        self.lock = threading.Lock()

    # open the window, or bring it to the front if it's already open
    def open(self, api):
        with self.lock:
            if self.window:
                self.window.restore()     #it could be minimized
                self.window.show()
                return
            main_window = webview.windows[0]
            self.window = webview.create_window(
                title="Profile",
                url=PROFILE_URL,
                width=PROFILE_SIZE,
                height=PROFILE_SIZE,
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

    def _run_in_main_window(self, script):
        for window in webview.windows:
            if window is not self.window:
                window.run_js(script)

    # update name and picture in the top bar of the main window
    def show_account(self, account):
        self._run_in_main_window(f"if (typeof show_account === 'function') show_account({json.dumps(account)})")

    # show again the page of the main window with the new data (only if it's the given one)
    def reload_main_window(self, page=""):
        self._run_in_main_window(f"if (location.pathname.endsWith({json.dumps(page)})) location.reload()")
