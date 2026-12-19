//parts shared by the tables of the assets (favorites and portfolios)

export function create_element(tag, class_name, text = '') {
    const element = document.createElement(tag);
    element.className = class_name;
    element.textContent = text;
    return element;
}

//logo, ticker, tags and name, with a link to the page of the asset
export function create_asset_cell(asset, url) {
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

//color and arrow of a change (%)
export function get_change_class(change) {
    if (change == null) return 'value-missing';
    if (change === 0) return '';
    return change > 0 ? 'change-up' : 'change-down';
}
