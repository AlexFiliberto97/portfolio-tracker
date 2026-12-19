//price with thousands separators and 2 decimals
//prices below 1 keep their significant digits instead, so very cheap coins are not shown as 0.00 (e.g. 0.0000042)
export function format_price(price) {
    const value = Number(price);
    if (value !== 0 && Math.abs(value) < 1) return value.toLocaleString('en-US', { maximumSignificantDigits: 5 });
    return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
