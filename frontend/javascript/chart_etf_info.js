//e.g. 58400 (millions) -> "58.4B"
function format_fund_size(millions) {
    return millions >= 1000 ? `${Number((millions / 1000).toFixed(2))}B` : `${Number(millions.toFixed(2))}M`;
}

//e.g. "Physical (Optimized sampling)"
function get_replication(details) {
    if (!details.replication || !details.replication_method) return details.replication;
    return `${details.replication} (${details.replication_method})`;
}

//e.g. "Distributing (Quarterly)"
function get_distribution(details) {
    if (!details.distribution_policy || !details.distribution_frequency) return details.distribution_policy;
    return `${details.distribution_policy} (${details.distribution_frequency})`;
}

//number of rows that fit in the card
const MAX_ROWS = 7;

//label and value of each row, the most important first: the last ones are shown only if some of the others are missing
function get_rows(details) {
    return [
        ['Index', details.index],
        ['TER', details.ter != null ? `${details.ter}%` : null],
        ['Fund size (EUR)', details.fund_size != null ? format_fund_size(details.fund_size) : null],
        ['Distribution policy', get_distribution(details)],
        ['Replication', get_replication(details)],
        ['Holdings', details.holdings != null ? details.holdings.toLocaleString('en-US') : null],
        ['Inception date', details.inception_date],
        ['Domicile', details.domicile],
        ['Provider', details.provider]
    ];
}

function create_element(tag, class_name, text) {
    const element = document.createElement(tag);
    element.className = class_name;
    if (text !== undefined) element.textContent = text;
    return element;
}

export function create_info_row([label, value]) {
    const row = create_element('div', 'supply-row');
    const value_element = create_element('span', 'supply-value', value);
    value_element.title = value;
    row.append(create_element('span', 'supply-label', label), value_element);
    return row;
}

//details is null if justETF is not reachable, the single missing info are not shown
export function generate_etf_info_card(details) {
    const rows = details
        ? get_rows(details).filter(([, value]) => value).slice(0, MAX_ROWS).map(create_info_row)
        : [create_element('div', 'card-empty', 'No info available')];
    document.getElementById('etf-info-list').replaceChildren(...rows);
}
