import { format_price } from './format_price.js';

//order of the change columns
const CHANGE_PERIODS = ['1D', '1W', '1M', 'YTD', '1Y'];

const TREND_WIDTH = 104;
const TREND_HEIGHT = 32;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const favorites_table = document.getElementById('favorites-table');
const favorites_rows = document.getElementById('favorites-rows');

function create_element(tag, class_name, text = '') {
    const element = document.createElement(tag);
    element.className = class_name;
    element.textContent = text;
    return element;
}

//the message is shown instead of the table if there are no favorites
function update_visibility() {
    const is_empty = favorites_rows.children.length === 0;
    favorites_table.classList.toggle('invisible', is_empty);
    document.getElementById('favorites-empty').classList.toggle('invisible', !is_empty);
}

function create_star_cell(asset, row) {
    const button = create_element('button', 'favorite-btn active');
    button.type = 'button';
    button.title = 'Remove from favorites';
    button.append(document.querySelector('.sidebar-btn svg').cloneNode(true));
    button.addEventListener('click', async (event) => {
        event.stopPropagation();     //the click on the row opens the asset
        await window.pywebview.api.set_favorite(asset.asset_id, false);
        row.remove();
        update_visibility();
    });
    const cell = create_element('td', 'col-star');
    cell.append(button);
    return cell;
}

function create_asset_cell(asset, url) {
    const image = document.createElement('img');
    image.src = asset.asset_thumbnail;
    image.alt = '';
    const text = create_element('span', 'asset-text');
    const ticker = create_element('span', 'asset-ticker', asset.asset_ticker);
    ticker.insertAdjacentHTML('beforeend', asset.html_tags.join(''));
    text.append(ticker, create_element('span', 'asset-name', asset.asset_name));
    const link = create_element('a', 'asset-link');
    link.href = url;
    link.title = asset.asset_name;
    link.append(image, text);
    const cell = create_element('td', 'col-asset');
    cell.append(link);
    return cell;
}

//row of an asset, without the prices
function create_row(asset) {
    const url = `asset_details.html?asset_id=${encodeURIComponent(asset.asset_id)}`;
    const row = document.createElement('tr');
    row.dataset.assetId = asset.asset_id;
    row.addEventListener('click', () => { window.location.href = url; });

    row.append(
        create_star_cell(asset, row),
        create_asset_cell(asset, url),
        create_element('td', 'col-price value-missing', '...'),
        ...CHANGE_PERIODS.map(() => create_element('td', 'col-change')),
        create_element('td', 'col-trend')
    );
    return row;
}

function get_change_class(change) {
    if (change == null) return 'value-missing';
    if (change === 0) return '';
    return change > 0 ? 'change-up' : 'change-down';
}

//line with the prices of the last month, green or red like the 1M change
function create_trend_line(prices, change) {
    const min = Math.min(...prices);
    const range = Math.max(...prices) - min || 1;
    const points = prices.map((price, index) => {
        const x = index / (prices.length - 1) * TREND_WIDTH;
        const y = TREND_HEIGHT - 2 - (price - min) / range * (TREND_HEIGHT - 4);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
    svg.setAttribute('viewBox', `0 0 ${TREND_WIDTH} ${TREND_HEIGHT}`);
    svg.setAttribute('class', `trend-line ${get_change_class(change)}`);
    const line = document.createElementNS(SVG_NAMESPACE, 'polyline');
    line.setAttribute('points', points.join(' '));
    svg.append(line);
    return svg;
}

//summary: last price, changes and trend of the asset, null if they are not available
function fill_prices(row, summary) {
    const price_cell = row.querySelector('.col-price');
    const change_cells = row.querySelectorAll('.col-change');
    price_cell.classList.toggle('value-missing', !summary);
    if (!summary) {
        price_cell.textContent = '-';
        change_cells.forEach((cell) => {
            cell.classList.add('value-missing');
            cell.textContent = '-';
        });
        return;
    }

    price_cell.replaceChildren(
        format_price(summary.last_price),
        create_element('span', 'price-currency', summary.currency)
    );
    CHANGE_PERIODS.forEach((period, index) => {
        const change = summary.changes[period];
        const text = change == null ? '-' : `${Math.abs(change).toFixed(2)}%`;
        change_cells[index].replaceChildren(create_element('span', get_change_class(change), text));
    });
    if (summary.trend.length > 1) {
        row.querySelector('.col-trend').replaceChildren(create_trend_line(summary.trend, summary.changes['1M']));
    }
}

window.addEventListener('pywebviewready', async () => {
    if (await open_start_page()) return;

    const favorites = await window.pywebview.api.get_favorites();
    favorites_rows.replaceChildren(...favorites.map(create_row));
    update_visibility();
    if (favorites.length === 0) return;

    //the prices take longer, so the rows are shown before them
    const summaries = await window.pywebview.api.get_favorites_prices();
    for (const row of favorites_rows.children) fill_prices(row, summaries[row.dataset.assetId]);
});
