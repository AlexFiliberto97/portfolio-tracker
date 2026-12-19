//side (px) of the saved picture: the photos are cropped and resized, so the pages stay fast
const PICTURE_SIZE = 256;

//time (ms) without typing after which the name is saved
const NAME_SAVE_DELAY = 400;

const name_input = document.getElementById('name-input');
const picture_input = document.getElementById('picture-input');
const picture_error = document.getElementById('picture-error');
const empty_picture = document.querySelector('#profile-picture svg').cloneNode(true);

//only one view is visible: settings, accounts or delete confirmation
function show_view(view_id) {
    document.querySelectorAll('.profile-view').forEach(view => view.classList.toggle('invisible', view.id !== view_id));
}
document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => show_view(button.dataset.view));
});

/* ---------------------------------- picture ---------------------------------- */

//without a picture there is nothing to delete, so the upload takes the whole circle
function show_profile_picture(picture) {
    show_account_picture(document.getElementById('profile-picture'), picture);
    document.getElementById('picture-box').classList.toggle('without-picture', !picture);
}

//square image (data url) with the center of the photo
async function crop_picture(file) {
    const photo = await createImageBitmap(file);
    const side = Math.min(photo.width, photo.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = PICTURE_SIZE;
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, PICTURE_SIZE, PICTURE_SIZE);
    return canvas.toDataURL('image/png');
}

//null removes the picture
async function save_picture(picture) {
    const account = await window.pywebview.api.set_account_picture(picture);
    show_profile_picture(account.picture);
}

document.getElementById('change-picture-btn').addEventListener('click', () => picture_input.click());
document.getElementById('remove-picture-btn').addEventListener('click', () => {
    picture_error.textContent = '';
    save_picture(null);
});

picture_input.addEventListener('change', async () => {
    const file = picture_input.files[0];
    if (!file) return;
    picture_error.textContent = '';
    let picture;
    try {
        picture = await crop_picture(file);
    } catch (error) {
        picture_error.textContent = 'This image can\'t be opened';
    }
    picture_input.value = '';     //so the same file can be chosen again
    if (picture) await save_picture(picture);
});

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
