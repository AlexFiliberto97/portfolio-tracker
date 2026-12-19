from webview.errors import JavascriptException
import threading
import traceback

# if the user leaves a page while it's waiting for some data, pywebview can't deliver them and raises an error:
# nobody needs those data anymore, so the error is ignored
def is_page_left_error(error):
    if not isinstance(error, JavascriptException) or not isinstance(error.args[0], dict):
        return False
    if error.args[0].get("name") != "TypeError":     #the callback of the old page doesn't exist in the new one
        return False
    return any(frame.name == "_call" for frame in traceback.extract_tb(error.__traceback__))

# all the other errors are shown as usual
def ignore_page_left_errors():
    default_hook = threading.excepthook

    def _hook(args):
        if not is_page_left_error(args.exc_value):
            default_hook(args)

    threading.excepthook = _hook
