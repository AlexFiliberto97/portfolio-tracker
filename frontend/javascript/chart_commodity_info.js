import { create_info_row } from './chart_etf_info.js';
import { format_price } from './format_price.js';

//info about the futures contract: the missing ones are not shown
export function generate_commodity_info_card(details) {
    const rows = [
        ['Price unit', details.price_unit],
        ['Contract size', details.contract_size],
        ['Exchange', details.exchange],
        ['Contract expiry', details.expiry_date],
        ['Open interest', details.open_interest ? details.open_interest.toLocaleString('en-US') : null],
        ['52-week high', details.year_high ? format_price(details.year_high) : null],
        ['52-week low', details.year_low ? format_price(details.year_low) : null]
    ];
    document.getElementById('commodity-info-list').replaceChildren(
        ...rows.filter(([, value]) => value).map(create_info_row)
    );
}
