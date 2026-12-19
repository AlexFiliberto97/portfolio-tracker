//max number of assets found, so the list fits in the window
const MAX_WINDOW_RESULTS = 4;

const asset_input = document.getElementById('asset-input');
const asset_results = document.getElementById('asset-results');
const date_input = document.getElementById('date-input');
const quantity_input = document.getElementById('quantity-input');
const price_input = document.getElementById('price-input');
const price_currency = document.getElementById('price-currency');
const add_btn = document.getElementById('add-btn');
const error_box = document.getElementById('asset-error');

let portfolio_id = null;
let chosen_asset = null;

//YYYY-MM-DD, in the time zone of the computer
function get_today() {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}
date_input.value = date_input.max = get_today();

function choose_asset(asset) {
    chosen_asset = asset;
    add_btn.disabled = !asset;
    price_currency.textContent = '';
    price_input.value = '';
    suggest_price();
}

//the price of the chosen day is written in the field, but it can be changed
let last_price_request = 0;
async function suggest_price() {
    const request = ++last_price_request;
    const date = date_input.value;
    price_input.placeholder = '';
    if (!chosen_asset || !date || date > date_input.max) return;
    price_input.value = '';
    price_input.placeholder = '...';
    let result = null;
    try {
        result = await window.pywebview.api.get_price_on(chosen_asset.asset_id, date);
    } catch (error) {
        console.warn('Price not available', error);
    }
    if (request !== last_price_request) return;
    price_input.placeholder = '';
    price_currency.textContent = result ? `(${result.currency})` : '';
    //a price typed in the meantime is kept
    if (result?.price && price_input.value === '') price_input.value = Number(result.price.toPrecision(7));
}
date_input.addEventListener('change', suggest_price);

function create_text(class_name, text) {
    const element = document.createElement('span');
    element.className = class_name;
    element.textContent = text;
    return element;
}

function create_result(asset) {
    const image = document.createElement('img');
    image.src = asset.asset_thumbnail;
    image.alt = '';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'asset-result';
    button.append(image, create_text('asset-result-name', asset.asset_name), create_text('asset-result-ticker', asset.asset_ticker));
    button.addEventListener('click', () => {
        asset_input.value = asset.asset_name;
        asset_results.replaceChildren();
        choose_asset(asset);
        quantity_input.focus();
    });
    return button;
}

asset_input.addEventListener('input', () => {
    choose_asset(null);
    const query = normalize_text(asset_input.value).trim();
    const assets = query ? find_assets(query, MAX_WINDOW_RESULTS) : [];
    asset_results.replaceChildren(...assets.map(create_result));
    if (query && assets.length === 0) asset_results.append(create_text('asset-no-results', 'No matches'));
});

//enter chooses the first asset found
asset_input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || chosen_asset) return;
    event.preventDefault();
    asset_results.querySelector('button')?.click();
});

document.getElementById('asset-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const quantity = Number(quantity_input.value);
    if (!(quantity > 0)) {
        error_box.textContent = 'The quantity must be more than zero';
        return;
    }
    error_box.textContent = '';
    add_btn.disabled = true;     //a double click must not add the asset twice
    try {
        await window.pywebview.api.add_purchase(portfolio_id, chosen_asset.asset_id, date_input.value, quantity, Number(price_input.value));
        await window.pywebview.api.close_add_asset();
    } catch (error) {
        console.error('Asset not added', error);
        error_box.textContent = 'Something went wrong, try again';
        add_btn.disabled = false;
    }
});

window.addEventListener('pywebviewready', async () => {
    portfolio_id = await window.pywebview.api.get_add_asset_portfolio();
    asset_input.focus();
});
