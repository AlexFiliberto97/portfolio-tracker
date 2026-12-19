//time (ms) without typing after which the name is saved
const NAME_SAVE_DELAY = 400;

const name_input = document.getElementById('name-input');
const empty_picture = document.querySelector('#profile-picture svg').cloneNode(true);

/* ---------------------------------- picture ---------------------------------- */

//called by settings_window.js, null removes the picture
async function save_picture(picture) {
    const account = await window.pywebview.api.set_account_picture(picture);
    show_profile_picture(account.picture);
}

/* ----------------------------------- name ------------------------------------ */

let saved_name = '';
let name_timer = null;
let name_saving = Promise.resolve();

//an empty name is not saved
function save_name() {
    clearTimeout(name_timer);
    const name = name_input.value.trim();
    if (name === '' || name === saved_name) return name_saving;
    saved_name = name;
    name_saving = name_saving.then(() => window.pywebview.api.set_account_name(name));
    return name_saving;
}

name_input.addEventListener('input', () => {
    clearTimeout(name_timer);
    name_timer = setTimeout(save_name, NAME_SAVE_DELAY);
});
name_input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') name_input.blur();
});
name_input.addEventListener('blur', () => {
    save_name();
    name_input.value = saved_name;
});

/* -------------------------------- preferences -------------------------------- */

//options: list of [value, text]
function fill_select(select, options, value) {
    select.replaceChildren(...options.map(([option_value, text]) => new Option(text, option_value)));
    select.value = value;
}

//the empty value is null (e.g. no currency chosen)
for (const [select_id, preference] of [['start-page-select', 'start_page'], ['chart-period-select', 'chart_period'], ['currency-select', 'currency']]) {
    const select = document.getElementById(select_id);
    select.addEventListener('change', () => window.pywebview.api.set_preference(preference, select.value || null));
}

/* ---------------------------------- accounts --------------------------------- */

//shows the data of the account in use
async function load_profile() {
    const profile = await window.pywebview.api.get_profile();
    saved_name = profile.name;
    name_input.value = profile.name;
    picture_error.textContent = '';
    show_profile_picture(profile.picture);

    fill_select(document.getElementById('start-page-select'), [
        ['last_asset', 'Last asset opened'],
        ['portfolio', 'Portfolio'],
        ['favorites', 'Favorites'],
        ...profile.start_assets.map(asset => [asset.asset_id, asset.asset_name])
    ], profile.preferences.start_page);
    fill_select(document.getElementById('chart-period-select'), profile.chart_periods.map(period => [period, period]), profile.preferences.chart_period);
    fill_select(document.getElementById('currency-select'), [
        ['', 'Original'],
        ...profile.currencies.map(currency => [currency, currency])
    ], profile.preferences.currency ?? '');
}

//runs an operation that changes the account in use, then shows the new one
async function change_account(operation) {
    await save_name();     //the name being typed belongs to the old account
    await operation();
    await load_profile();
    show_view('settings-view');
}

function create_account_row(account) {
    const picture = document.createElement('span');
    picture.className = 'account-picture';
    picture.append(empty_picture.cloneNode(true));
    show_account_picture(picture, account.picture);
    const name = document.createElement('span');
    name.className = 'account-row-name';
    name.textContent = account.name;
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'account-row';
    row.classList.toggle('active', account.is_current);
    row.append(picture, name);
    row.addEventListener('click', () => {
        if (account.is_current) show_view('settings-view');
        else change_account(() => window.pywebview.api.switch_account(account.account_id));
    });
    return row;
}

document.getElementById('switch-account-btn').addEventListener('click', async () => {
    await save_name();
    const accounts = await window.pywebview.api.get_accounts();
    document.getElementById('accounts-list').replaceChildren(...accounts.map(create_account_row));
    show_view('accounts-view');
});

document.getElementById('new-account-btn').addEventListener('click', async () => {
    await change_account(() => window.pywebview.api.create_account());
    name_input.select();     //the first thing to do is to choose the name
});

document.getElementById('delete-account-btn').addEventListener('click', () => {
    document.getElementById('delete-title').textContent = `Delete "${saved_name}"?`;
    show_view('delete-view');
});
document.getElementById('confirm-delete-btn').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;     //a double click must not delete two accounts
    await change_account(() => window.pywebview.api.delete_account());
    button.disabled = false;
});

window.addEventListener('pywebviewready', load_profile);
