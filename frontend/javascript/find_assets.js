//search of the assets, used by the search bar and by the window to add an asset to a portfolio

//load full asset list
let full_asset_list = [];
window.addEventListener('pywebviewready', async () => {
    full_asset_list = await window.pywebview.api.get_full_asset_list();
});

const NO_MATCH = -1;

//lower case without accents, e.g. "Nestlé" -> "nestle"
function normalize_text(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

//0: same ticker or name, 1: the ticker or the name starts with the query, 2: it contains the query, 3: it contains all its words
function get_match_rank(asset, query) {
    //the id of the cryptos is skipped because it always ends with USDT (e.g. BTCUSDT), unless it's typed in full
    const texts = [asset.asset_name, asset.asset_ticker].map(normalize_text);
    const id = asset.asset_id.toLowerCase();
    if (asset.asset_type !== 'crypto' || query === id) texts.push(id);

    //the ticker also counts without the exchange (e.g. SWDA for SWDA.MI)
    if (asset.asset_type !== 'crypto') texts.push(asset.asset_ticker.split('.')[0].toLowerCase());

    if (texts.includes(query)) return 0;
    if (texts.some(text => text.startsWith(query))) return 1;
    if (texts.some(text => text.includes(query))) return 2;
    if (query.split(/\s+/).every(word => texts.some(text => text.includes(word)))) return 3;
    return NO_MATCH;
}

//search filter: the best matches first, in the original order when they are equal
function find_assets(normalized_query, max_results) {
    return full_asset_list
        .map(asset => ({ asset, rank: get_match_rank(asset, normalized_query) }))
        .filter(match => match.rank !== NO_MATCH)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, max_results)
        .map(match => match.asset);
}
