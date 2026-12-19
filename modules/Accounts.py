from modules import utils
import mimetypes
import threading
import base64
import json
import os

# each account has its own file with all its personal data (not in the repository): data/accounts/<account_id>.json
ACCOUNTS_FOLDER = "data/accounts"

DEFAULT_ACCOUNT_ID = "default"

# file with the id of the account in use
CURRENT_ACCOUNT_FILE = "current.txt"

MAX_NAME_LENGTH = 40

# the pictures chosen in the profile window are converted to this format by its page
PICTURE_PREFIX = "data:image/png;base64,"

# data of a new account: every new personal info must be added here with its initial value
# (the accounts created before get it automatically)
def get_empty_account(account_id):
    return {
        "account_id": account_id,
        "name": "Account",     #full name, shown in the top bar
        "picture": None,    #file name of the profile picture, in the accounts folder
        "favorites": [],    #ids of the favorite assets, in the order in which they were added
        "last_asset": None,     #id of the last asset opened
        "preferences": {
            "start_page": "last_asset",     #"last_asset", "favorites" or the id of an asset
            "chart_period": "YTD",
            "currency": None    #currency of the prices in the favorites, None: the one of each asset
        }
    }

# ids of all the accounts, from the oldest
def get_account_ids():
    if not os.path.isdir(ACCOUNTS_FOLDER):
        return []
    files = [file for file in os.scandir(ACCOUNTS_FOLDER) if file.name.endswith(".json")]
    return sorted((file.name[:-len(".json")] for file in files), key=lambda account_id: (account_id != DEFAULT_ACCOUNT_ID, len(account_id), account_id))

# account used the last time (the first one if it's not there anymore)
def load_current_account():
    account_ids = get_account_ids()
    try:
        with open(f"{ACCOUNTS_FOLDER}/{CURRENT_ACCOUNT_FILE}", encoding="utf-8") as file:
            account_id = file.read().strip()
    except OSError:
        account_id = None
    if account_id not in account_ids:
        account_id = account_ids[0] if account_ids else DEFAULT_ACCOUNT_ID
    return Account(account_id)

def save_current_account(account_id):
    os.makedirs(ACCOUNTS_FOLDER, exist_ok=True)
    with open(f"{ACCOUNTS_FOLDER}/{CURRENT_ACCOUNT_FILE}", "w", encoding="utf-8") as file:
        file.write(account_id)

def create_account():
    account_ids = get_account_ids()
    number = 2
    while f"account_{number}" in account_ids:
        number += 1
    account = Account(f"account_{number}")
    account.set_name(f"Account {number}")
    return account


class Account:

    def __init__(self, account_id=DEFAULT_ACCOUNT_ID):
        self.account_id = account_id
        self.path = f"{ACCOUNTS_FOLDER}/{account_id}.json"
        self.lock = threading.Lock()
        self.data = get_empty_account(account_id)
        if os.path.exists(self.path):
            saved_data = utils.load_json(self.path)
            preferences = {**self.data["preferences"], **saved_data.get("preferences", {})}
            self.data.update({**saved_data, "preferences": preferences})

    # written to another file that then replaces the old one, so the data are never lost halfway
    def _save(self, data):
        os.makedirs(ACCOUNTS_FOLDER, exist_ok=True)
        temporary_path = f"{self.path}.tmp"
        with open(temporary_path, "w", encoding="utf-8") as file:
            json.dump(data, file, indent=2, ensure_ascii=False)
        os.replace(temporary_path, self.path)
        self.data = data

    # delete the files of the account
    def delete(self):
        with self.lock:
            for path in (self.path, f"{ACCOUNTS_FOLDER}/{self.account_id}_picture.png"):
                if os.path.exists(path):
                    os.remove(path)

    def set_preference(self, name, value):
        with self.lock:
            self._save({**self.data, "preferences": {**self.data["preferences"], name: value}})

    def set_last_asset(self, asset_id):
        if asset_id != self.data["last_asset"]:
            with self.lock:
                self._save({**self.data, "last_asset": asset_id})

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

    # change the name (an empty one is ignored)
    def set_name(self, name):
        name = " ".join(name.split())[:MAX_NAME_LENGTH].strip()
        if name:
            with self.lock:
                self._save({**self.data, "name": name})

    # save a new profile picture (png data url) or remove it (None)
    def set_picture(self, picture):
        file_name = f"{self.account_id}_picture.png"
        path = f"{ACCOUNTS_FOLDER}/{file_name}"
        with self.lock:
            if picture is None:
                self._save({**self.data, "picture": None})
                if os.path.exists(path):
                    os.remove(path)
                return
            if not picture.startswith(PICTURE_PREFIX):
                raise ValueError("The profile picture must be a png")
            content = base64.b64decode(picture[len(PICTURE_PREFIX):], validate=True)
            os.makedirs(ACCOUNTS_FOLDER, exist_ok=True)
            with open(f"{path}.tmp", "wb") as file:
                file.write(content)
            os.replace(f"{path}.tmp", path)
            self._save({**self.data, "picture": file_name})

    def is_favorite(self, asset_id):
        return asset_id in self.data["favorites"]

    # add or remove an asset from the favorites
    def set_favorite(self, asset_id, is_favorite):
        with self.lock:
            favorites = [favorite for favorite in self.data["favorites"] if favorite != asset_id]
            if is_favorite:
                favorites.append(asset_id)
            self._save({**self.data, "favorites": favorites})
