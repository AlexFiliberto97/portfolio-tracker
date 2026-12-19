
//defining input fields
const searchInput = document.getElementById('assetSearchInput');
const searchResults = document.getElementById('searchResults');

//the list is very long, so only the best matches are shown
const MAX_RESULTS = 50;

//event listener (typing on searchbar)
searchInput.addEventListener('input', async (e) => {

    const query = normalize_text(e.target.value).trim();
    if (query.length === 0) {
        searchResults.classList.remove('active');
        searchResults.innerHTML = '';
        return;
    }

    renderResults(find_assets(query, MAX_RESULTS));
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