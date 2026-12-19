
//defining input fields
const searchInput = document.getElementById('assetSearchInput');
const searchResults = document.getElementById('searchResults');

//load full asset list
let full_asset_list = [];
window.addEventListener('pywebviewready', async () => {
    full_asset_list = await window.pywebview.api.get_full_asset_list();
});

const NO_MATCH = -1;

//the list is very long, so only the best matches are shown
const MAX_RESULTS = 50;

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

//event listener (typing on searchbar)
searchInput.addEventListener('input', async (e) => {

    const query = normalize_text(e.target.value).trim();
    if (query.length === 0) {
        searchResults.classList.remove('active');
        searchResults.innerHTML = '';
        return;
    }

    //search filter: the best matches first, in the original order when they are equal
    const filtered = full_asset_list
        .map(asset => ({ asset, rank: get_match_rank(asset, query) }))
        .filter(match => match.rank !== NO_MATCH)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, MAX_RESULTS)
        .map(match => match.asset);
    renderResults(filtered);
});

//render search result
function renderResults(items) {

    searchResults.innerHTML = '';
    if (items.length === 0) {
        searchResults.innerHTML = '<div class="no-results">No matches</div>';
    } else {
        items.forEach(item => {

            item_sub = item.asset_id;
            const el = document.createElement('div');
            el.className = 'search-item';
            el.innerHTML = `
                <div class="item-info">
                    <img src="${item.asset_thumbnail}" alt="${item.asset_name}" class="item-icon" loading="lazy" onerror="this.style.display='none'">
                    <div class="item-details">
                        <span class="item-name">${item.asset_name}</span>
                        <span class="item-sub">${item_sub}</span>
                    </div>
                </div>
            `;

            el.addEventListener('click', () => {
                searchInput.value = item.asset_name;
                searchResults.classList.remove('active');
                window.location.href = `asset_details.html?asset_id=${item.asset_id}`;
            });
            searchResults.appendChild(el);
        });
    }
    searchResults.classList.add('active');
}

//todo: what this code does?
document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-container')) {
        searchResults.classList.remove('active');
    }
});


window.addEventListener('scroll', () => {
    const topBar = document.querySelector('.top-bar');
    if (!topBar) return;

    if (window.scrollY > 5) {
        topBar.classList.add('scrolled');
    } else {
        topBar.classList.remove('scrolled');
    }
});