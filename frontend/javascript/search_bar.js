
//defining input fields
const searchInput = document.getElementById('assetSearchInput');
const searchResults = document.getElementById('searchResults');

//load full asset list
let full_asset_list = [];
window.addEventListener('pywebviewready', async () => {
    full_asset_list = await window.pywebview.api.get_full_asset_list();
});

//event listener (typing on searchbar)
searchInput.addEventListener('input', async (e) => {

    const query = e.target.value.toLowerCase().trim();
    if (query.length === 0) {
        searchResults.classList.remove('active');
        searchResults.innerHTML = '';
        return;
    }

    //search filter
    const filtered = full_asset_list.filter(asset =>
        asset.asset_name.toLowerCase().includes(query) ||
        asset.asset_id.toLowerCase().includes(query)
    );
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
                    <img src="${item.asset_thumbnail}" alt="${item.asset_name}" class="item-icon" onerror="this.style.display='none'">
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