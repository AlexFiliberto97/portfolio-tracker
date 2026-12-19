//number of boxes that fit in the card
const MAX_HOLDINGS = 10;

function create_element(tag, class_name, text) {
    const element = document.createElement(tag);
    element.className = class_name;
    if (text !== undefined) element.textContent = text;
    return element;
}

//logo of the company, or its initial if it's not tracked by the app
function create_icon(holding) {
    if (!holding.asset_thumbnail) return create_element('span', 'holding-icon holding-initial', holding.name.charAt(0));
    const icon = create_element('span', 'holding-icon');
    const img = document.createElement('img');
    img.src = holding.asset_thumbnail;
    img.alt = '';
    icon.append(img);
    return icon;
}

//the box is a link to the details page if the company is tracked by the app
function create_box(holding, max_percentage) {
    const box = create_element(holding.asset_id ? 'a' : 'div', 'holding-box');
    if (holding.asset_id) box.href = `asset_details.html?asset_id=${encodeURIComponent(holding.asset_id)}`;
    box.title = holding.name;

    //green line: the one of the biggest holding is as long as the box, the others are in proportion
    const line = create_element('span', 'holding-line');
    line.style.width = `${holding.percentage / max_percentage * 100}%`;

    box.append(
        line,
        create_icon(holding),
        create_element('span', 'holding-name', holding.name),
        create_element('span', 'holding-weight', `${holding.percentage.toFixed(2)}%`)
    );
    return box;
}

//holdings: list of {name, percentage, asset_id, asset_thumbnail}, it can be empty (e.g. swap based etfs)
export function generate_top_holdings_card(holdings) {
    const top_holdings = (holdings || []).slice(0, MAX_HOLDINGS);
    const max_percentage = Math.max(...top_holdings.map(holding => holding.percentage));
    const list = document.getElementById('holdings-list');
    list.classList.toggle('holdings-empty', top_holdings.length === 0);
    list.replaceChildren(...(top_holdings.length > 0
        ? top_holdings.map(holding => create_box(holding, max_percentage))
        : [create_element('div', 'card-empty', 'No holdings available')]));
}
