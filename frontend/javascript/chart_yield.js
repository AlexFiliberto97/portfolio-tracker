//number of providers that fit in the card
const MAX_PROVIDERS = 6;

const MARKET_NAMES = { cefi: 'CeFi', defi: 'DeFi' };

//one tag for each value (e.g. "Earn, Staking")
function create_tags(values) {
    const tags = values.split(',').map(value => value.trim()).filter(Boolean);
    return `<div class="yield-tags">${tags.map(tag => `<span class="crypto-tag">${MARKET_NAMES[tag] || tag}</span>`).join('')}</div>`;
}

//the link covers the whole row (see .yield-link in the css)
function create_provider_name(item) {
    if (!/^https:\/\//i.test(item.link || '')) return `<span class="yield-name">${item.name}</span>`;
    return `<a class="yield-name yield-link" href="${new URL(item.link).href}" target="_blank" rel="noopener">${item.name}</a>`;
}

export function generate_yield_card(containerId, yieldData) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (yieldData.length === 0) {
        container.innerHTML = `
            <div class="yield-card">
                <div class="card-title">Yield & staking providers</div>
                <div class="card-empty">No providers available</div>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="yield-card">
            <div class="card-title">Yield & staking providers</div>

            <table class="yield-data-table">
                <thead>
                    <tr>
                        <th>Provider</th>
                        <th>Type</th>
                        <th>APY</th>
                        <th>Market</th>
                    </tr>
                </thead>
                <tbody>
                    ${yieldData.slice(0, MAX_PROVIDERS).map(item => `
                        <tr>
                            <td>
                                <div class="yield-provider">
                                    <img src="${item.icon}" class="yield-icon" alt="${item.name}">
                                    ${create_provider_name(item)}
                                </div>
                            </td>
                            <td>${create_tags(item.type)}</td>
                            <td class="yield-apy-val">${item.apy}</td>
                            <td>${create_tags(item.market)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}