export function generate_yield_card(containerId, yieldData) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
        <div class="yield-card">
            <div class="yield-card-header">
                <span class="yield-title">Yield & Staking Providers</span>
            </div>

            <div class="yield-table-wrapper">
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
                        ${yieldData.map(item => `
                            <tr>
                                <td>
                                    <div class="yield-provider">
                                        <img src="${item.icon}" class="yield-icon" alt="${item.name}">
                                        <span class="yield-name">${item.name}</span>
                                    </div>
                                </td>
                                <td><span class="yield-type-tag">${item.type}</span></td>
                                <td class="yield-apy-val">${item.apy}%</td>
                                <td><span class="yield-market ${item.market.toLowerCase()}">${item.market}</span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}