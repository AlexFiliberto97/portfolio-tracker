
//
export function generate_etf_pie_chart(containerId, etfData) {
    const container = document.getElementById(containerId);
    if (!container || !etfData) return;

    //Inseriamo la struttura html interna con titolo e selettore in stile terminale
    container.innerHTML = `
        <div class="etf-panel-card" style="border-radius: 12px; padding: 14px 16px; color: #fff; display: flex; flex-direction: column; height: 100%; box-sizing: border-box; overflow: hidden;">
            <div class="etf-header" style="display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; margin-bottom: 10px;">
                <span class="etf-title" style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">Country Allocation</span>
                <div class="timeframe-selector" id="etf-selector-btns" style="display: flex; gap: 4px; background: #0b0e14; padding: 2px; border-radius: 6px; border: 1px solid #1e2638;">
                    <button class="tf-btn active" data-view="country" style="background: #1e2638; color: #fff; border: none; font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 4px; cursor: pointer;">Country</button>
                    <button class="tf-btn" data-view="sector" style="background: transparent; color: #64748b; border: none; font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 4px; cursor: pointer;">Sector</button>
                    <button class="tf-btn" data-view="holding" style="background: transparent; color: #64748b; border: none; font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 4px; cursor: pointer;">Holdings</button>
                </div>
            </div>
            
            <div class="etf-content-area" style="flex-grow: 1; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center;">
                <canvas id="etfAllocationChart" style="width: 100%; height: 100%;"></canvas>
                
                <div id="etfHoldingsTableContainer" style="display: none; width: 100%; height: 100%; overflow-y: auto;">
                    <table class="yield-data-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 12px;">
                        <thead>
                            <tr>
                                <th style="color: #64748b; font-weight: 600; font-size: 10px; text-transform: uppercase; padding-bottom: 6px; border-bottom: 1px solid #1e2638; position: sticky; top: 0; background: #12161f;">Asset</th>
                                <th style="color: #64748b; font-weight: 600; font-size: 10px; text-transform: uppercase; padding-bottom: 6px; border-bottom: 1px solid #1e2638; position: sticky; top: 0; background: #12161f;">ISIN</th>
                                <th style="color: #64748b; font-weight: 600; font-size: 10px; text-transform: uppercase; padding-bottom: 6px; border-bottom: 1px solid #1e2638; position: sticky; top: 0; background: #12161f; text-align: right;">Weight</th>
                            </tr>
                        </thead>
                        <tbody id="etf-holdings-tbody">
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    // Render iniziale sulla vista "Country"
    renderView('country', etfData, containerId);

    // Gestione click sui bottoni del selettore
    const buttons = container.querySelectorAll('#etf-selector-btns .tf-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => {
                b.classList.remove('active');
                b.style.background = 'transparent';
                b.style.color = '#64748b';
            });
            btn.classList.add('active');
            btn.style.background = '#1e2638';
            btn.style.color = '#fff';

            const view = btn.getAttribute('data-view');
            renderView(view, etfData, containerId);
        });
    });
}

// Funzione interna per switchare dinamicamente le viste
function renderView(viewType, etfData, containerId) {
    const canvas = document.getElementById('etfAllocationChart');
    const tableContainer = document.getElementById('etfHoldingsTableContainer');
    const titleEl = document.querySelector(`#${containerId} .etf-title`);

    if (viewType === 'country') {
        if (titleEl) titleEl.innerText = 'Country Allocation';
        if (canvas) canvas.style.display = 'block';
        if (tableContainer) tableContainer.style.display = 'none';
        renderDoughnut(etfData.countries, 'etfAllocationChart');
    } else if (viewType === 'sector') {
        if (titleEl) titleEl.innerText = 'Sector Allocation';
        if (canvas) canvas.style.display = 'block';
        if (tableContainer) tableContainer.style.display = 'none';
        renderDoughnut(etfData.sectors, 'etfAllocationChart');
    } else if (viewType === 'holding') {
        if (titleEl) titleEl.innerText = 'Top Holdings (ISIN)';
        if (canvas) canvas.style.display = 'none';
        if (tableContainer) tableContainer.style.display = 'block';

        const tbody = document.getElementById('etf-holdings-tbody');
        if (tbody && etfData.top_holdings) {
            tbody.innerHTML = etfData.top_holdings.map(item => `
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid rgba(30, 38, 56, 0.4); color: #f8fafc; font-weight: 600;">${item.name}</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid rgba(30, 38, 56, 0.4); color: #94a3b8; font-size: 11px;">${item.isin || 'N/A'}</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid rgba(30, 38, 56, 0.4); color: #34d399; font-weight: 700; text-align: right;">${item.percentage.toFixed(2)}%</td>
                </tr>
            `).join('');
        }
    }
}

// Funzione dedicata per disegnare la ciambella con bordo fino (cutout 82%)
function renderDoughnut(datasetItems, canvasId) {
    const chartElement = document.getElementById(canvasId);
    if (!chartElement || !datasetItems) return;

    const ctx = chartElement.getContext('2d');

    if (window.etfAllocationChartInstance) {
        window.etfAllocationChartInstance.destroy();
    }

    window.etfAllocationChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: datasetItems.map(i => i.name),
            datasets: [{
                data: datasetItems.map(i => i.percentage),
                backgroundColor: [
                    '#3b82f6', '#10b981', '#8b5cf6', '#f97316', '#ec4899',
                    '#06b6d4', '#eab308', '#64748b', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16', '#a855f7', '#334155'
                ],
                borderWidth: 1,
                borderColor: '#12161f'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: '#94a3b8',
                        font: { size: 10 },
                        boxWidth: 8,
                        padding: 8
                    }
                },
                tooltip: {
                    backgroundColor: '#12161f',
                    titleColor: '#f8fafc',
                    bodyColor: '#34d399',
                    borderColor: '#1e2638',
                    borderWidth: 1
                }
            },
            cutout: '82%'
        }
    });
}