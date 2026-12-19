from modules import utils
import mimetypes
import threading
import base64
import json
import os

# each account has its own file with all its personal data (not in the repository): data/accounts/<account_id>.json
ACCOUNTS_FOLDER = "data/accounts"

# todo: there is only one account for now, it will be chosen by the user when the accounts management is added
DEFAULT_ACCOUNT_ID = "default"

# data of a new account: every new personal info must be added here with its initial value
# (the accounts created before get it automatically)
def get_empty_account(account_id):
    return {
        "account_id": account_id,
        "name": "Account",     #full name, shown in the top bar
        "picture": None,    #file name of the profile picture, in the accounts folder
        "favorites": []     #ids of the favorite assets, in the order in which they were added
    }


class Account:

    def __init__(self, account_id=DEFAULT_ACCOUNT_ID):
        self.account_id = account_id
        self.path = f"{ACCOUNTS_FOLDER}/{account_id}.json"
        self.lock = threading.Lock()
        self.data = get_empty_account(account_id)
        if os.path.exists(self.path):
            self.data.update(utils.load_json(self.path))

    # written to another file that then replaces the old one, so the data are never lost halfway
    def _save(self, data):
        os.makedirs(ACCOUNTS_FOLDER, exist_ok=True)
        temporary_path = f"{self.path}.tmp"
        with open(temporary_path, "w", encoding="utf-8") as file:
            json.dump(data, file, indent=2, ensure_ascii=False)
        os.replace(temporary_path, self.path)
        self.data = data

    # profile picture as a data url (the pages can't read the accounts folder), None if there isn't one
    def get_picture(self):
        if not self.data["picture"]:
            return None
        path = f"{ACCOUNTS_FOLDER}/{self.data['picture']}"
        try:
            with open(path, "rb") as file:
                picture = base64.b64encode(file.read()).decode()
        except OSError as e:
            print(f"[Accounts] profile picture not available: {e!r}")
            return None
        return f"data:{mimetypes.guess_type(path)[0] or 'image/png'};base64,{picture}"

    def is_favorite(self, asset_id):
        return asset_id in self.data["favorites"]

    # add or remove an asset from the favorites
    def set_favorite(self, asset_id, is_favorite):
        with self.lock:
            favorites = [favorite for favorite in self.data["favorites"] if favorite != asset_id]
            if is_favorite:
                favorites.append(asset_id)
            self._save({**self.data, "favorites": favorites})
