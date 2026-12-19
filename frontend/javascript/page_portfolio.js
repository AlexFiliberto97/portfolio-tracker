import { format_price } from './format_price.js';
import { create_element, create_asset_cell, get_change_class } from './assets_table.js';
import { generate_price_chart } from './chart_historical_price.js';

//periods without the line of the money invested: it's usually far from the value, whose small changes would look flat
const SHORT_PERIODS = ['1D', '1W'];

//id of the portfolio shown, null: all of them together (it's kept in the url, so it's still there after a reload)
let portfolio_id = new URLSearchParams(window.location.search).get('portfolio_id');
let portfolios = [];
let period = 'YTD';

const get_element = (id) => document.getElementById(id);
const period_buttons = document.querySelectorAll('.timeframe-selector .tf-btn');
const default_icon = document.querySelector('#portfolio-icon svg').cloneNode(true);
const remove_icon = get_element('remove-icon').content.firstElementChild;

function get_portfolio() {
    return portfolios.find(portfolio => portfolio.portfolio_id === portfolio_id);
}

function format_gain(amount) {
    return `${amount > 0 ? '+' : ''}${format_price(amount)}`;
}

/* ---------------------------------- portfolios ---------------------------------- */

function create_tab(id, name, icon) {
    const tab = create_element('button', 'portfolio-tab');
    tab.type = 'button';
    tab.title = name;
    tab.classList.toggle('active', id === portfolio_id);
    if (id !== null) {
        const icon_box = create_element('span', 'account-picture portfolio-icon');
        icon_box.append(default_icon.cloneNode(true));
        show_account_picture(icon_box, icon);
        tab.append(icon_box);
    }
    tab.append(create_element('span', 'portfolio-tab-name', name));
    tab.addEventListener('click', () => { if (id !== portfolio_id) open_portfolio(id); });
    return tab;
}

//reads the portfolios again and shows tabs and header of one of them
async function show_portfolio(id) {
    portfolios = await window.pywebview.api.get_portfolios();
    portfolio_id = id;
    const portfolio = get_portfolio();
    if (!portfolio) portfolio_id = null;     //deleted, or of another account
    window.history.replaceState(null, '', portfolio ? `?portfolio_id=${portfolio_id}` : window.location.pathname);

    get_element('portfolio-tabs').replaceChildren(
        create_tab(null, 'All portfolios'),
        ...portfolios.map(item => create_tab(item.portfolio_id, item.name, item.icon))
    );
    get_element('portfolio-name').textContent = portfolio?.name ?? 'All portfolios';
    get_element('portfolio-description').textContent = portfolio?.description ?? '';
    show_account_picture(get_element('portfolio-icon'), portfolio?.icon);
    get_element('portfolio-actions').classList.toggle('invisible', !portfolio);
    get_element('holdings-table').classList.toggle('all-portfolios', !portfolio);
    get_element('portfolio-details').classList.toggle('invisible', portfolios.length === 0);
}

async function open_portfolio(id) {
    await show_portfolio(id);
    await load_details();
}

/* ------------------------------ value, chart and assets ------------------------------ */

function show_empty_message(title, message, button_text, on_click) {
    get_element('portfolio-empty').classList.remove('invisible');
    get_element('empty-title').textContent = title;
    get_element('empty-message').textContent = message;
    get_element('empty-btn').textContent = button_text ?? '';
    get_element('empty-btn').classList.toggle('invisible', !button_text);
    get_element('empty-btn').onclick = on_click;
}

function create_value_cell(class_name, text, currency = '') {
    const cell = create_element('td', class_name, text);
    if (currency) cell.append(create_element('span', 'price-currency', currency));
    return cell;
}

function create_gain_cell(gain) {
    const cell = create_element('td', 'col-gain');
    if (!gain) {
        cell.append(create_element('span', 'value-missing', '-'));
        return cell;
    }
    cell.append(create_element('span', 'gain-amount', format_gain(gain.amount)));
    if (gain.percentage !== null) {
        cell.append(create_element('span', `gain-percentage ${get_change_class(gain.percentage)}`, `${Math.abs(gain.percentage).toFixed(2)}%`));
    }
    return cell;
}

function create_remove_cell(asset) {
    const button = create_element('button', 'remove-btn');
    button.type = 'button';
    button.title = 'Remove from the portfolio';
    button.append(remove_icon.cloneNode(true));
    button.addEventListener('click', (event) => {
        event.stopPropagation();     //the click on the row opens the asset
        window.pywebview.api.open_remove_asset(portfolio_id, asset.asset_id);
    });
    const cell = create_element('td', 'col-remove');
    cell.append(button);
    return cell;
}

function create_holding_row(holding) {
    const url = `asset_details.html?asset_id=${encodeURIComponent(holding.asset_id)}`;
    const row = document.createElement('tr');
    row.addEventListener('click', () => { window.location.href = url; });
    row.append(
        create_asset_cell(holding.asset, url),
        create_value_cell('col-quantity', holding.quantity.toLocaleString('en-US', { maximumFractionDigits: 8 })),
        create_value_cell('col-price', format_price(holding.average_price), holding.price_currency),
        holding.last_price === null
            ? create_value_cell('col-price value-missing', '-')
            : create_value_cell('col-price', format_price(holding.last_price), holding.price_currency),
        create_value_cell('col-price', format_price(holding.value)),
        create_gain_cell(holding.gain),
        create_value_cell('col-weight', `${holding.weight.toFixed(1)}%`),
        create_remove_cell(holding.asset)
    );
    return row;
}

//a portfolio has no volumes, and the purchases don't count as gains in the percentages of the tooltip
function show_chart(chart) {
    if (!chart) {
        Chart.getChart('financialChart')?.destroy();
        return;
    }
    generate_price_chart(chart.labels, chart.values, chart.values.map(() => 0), chart.tooltips, {
        changes: chart.changes,
        invested: chart.invested,
        show_invested: !SHORT_PERIODS.includes(period)
    });
}

function show_details(details) {
    const is_empty = details.holdings.length === 0;
    get_element('portfolio-assets').classList.toggle('invisible', is_empty);
    get_element('portfolio-empty').classList.add('invisible');
    get_element('portfolio-value').textContent = format_price(details.value ?? 0);
    get_element('portfolio-currency').textContent = details.currency;

    //gain of the period of the chart
    const change = details.period_gain?.percentage ?? null;
    const badge = get_element('period-badge');
    badge.className = `change-badge ${change > 0 ? 'positive' : change < 0 ? 'negative' : 'neutral'}`;
    badge.classList.toggle('invisible', change === null);
    badge.textContent = change === null ? '' : `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
    badge.title = change === null ? '' : `${format_gain(details.period_gain.amount)} ${details.currency}`;

    get_element('holdings-rows').replaceChildren(...details.holdings.map(create_holding_row));
    show_chart(details.chart);

    if (portfolios.length === 0) {
        show_empty_message('No portfolios yet', 'Create one and add the assets you own', 'New portfolio', open_new_portfolio);
    } else if (is_empty && portfolio_id === null) {
        show_empty_message('No assets yet', 'Open one of your portfolios to add the assets you own');
    } else if (is_empty) {
        show_empty_message('No assets yet', 'Add the assets you own to see their value over time', 'Add asset', open_add_asset);
    }
}

//only the last request is shown: the portfolio or the period could change while the prices are loading
let last_request = 0;
async function load_details() {
    const request = ++last_request;
    const page = get_element('portfolio-details');
    page.classList.add('loading');
    try {
        const details = await window.pywebview.api.get_portfolio_details(portfolio_id, period);
        if (request === last_request) show_details(details);
    } catch (error) {
        if (request !== last_request) return;
        console.error('Portfolio not available', error);
        get_element('portfolio-assets').classList.add('invisible');
        show_empty_message('Portfolio not available', 'Something went wrong while loading it', 'Try again', load_details);
    } finally {
        if (request === last_request) page.classList.remove('loading');
    }
}

function set_period(new_period) {
    period = new_period;
    period_buttons.forEach(button => button.classList.toggle('active', button.textContent === period));
}

period_buttons.forEach(button => button.addEventListener('click', () => {
    set_period(button.textContent);
    load_details();
}));

/* ------------------------- windows (they are opened by the app) ------------------------- */

function open_new_portfolio() {
    window.pywebview.api.open_portfolio_settings(null);
}
function open_add_asset() {
    window.pywebview.api.open_add_asset(portfolio_id);
}
get_element('new-portfolio-btn').addEventListener('click', open_new_portfolio);
get_element('add-asset-btn').addEventListener('click', open_add_asset);
get_element('portfolio-settings-btn').addEventListener('click', () => window.pywebview.api.open_portfolio_settings(portfolio_id));

//called by the app after the changes made in the windows
window.open_portfolio = open_portfolio;
window.refresh_portfolios = (with_details) => with_details ? open_portfolio(portfolio_id) : show_portfolio(portfolio_id);

/* ------------------------------------- start ------------------------------------- */

window.addEventListener('pywebviewready', async () => {
    if (await open_start_page()) return;
    set_period(await window.pywebview.api.get_chart_period());
    await open_portfolio(portfolio_id);
});
