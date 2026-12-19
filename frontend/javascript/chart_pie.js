const SLICE_COLORS = [
    '#3b82f6', '#10b981', '#8b5cf6', '#f97316', '#ec4899', '#06b6d4', '#eab308',
    '#64748b', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16', '#a855f7', '#334155'
];

//space around the doughnut: title and selector are above it, the legend is on its right
//(see #pie-chart_container in css/page_asset_details.css)
const DOUGHNUT_PADDING = { top: 58, right: 310, bottom: 14, left: 22 };

let allocation_chart = null;

function create_legend_item(name, color) {
    const item = document.createElement('div');
    const square = document.createElement('span');
    const label = document.createElement('span');
    item.className = 'allocation-item';
    square.className = 'allocation-color';
    square.style.background = color;
    label.className = 'allocation-name';
    label.textContent = name;
    label.title = name;
    item.append(square, label);
    return item;
}

//two columns, filled from top to bottom
function draw_legend(allocation) {
    const legend = document.getElementById('etf-allocation-legend');
    legend.style.gridTemplateRows = `repeat(${Math.ceil(allocation.length / 2)}, auto)`;
    legend.replaceChildren(...allocation.map((item, i) => create_legend_item(item.name, SLICE_COLORS[i % SLICE_COLORS.length])));
}

//allocation: list of {name, percentage}
function draw_allocation(title, allocation) {
    if (allocation_chart) allocation_chart.destroy();
    document.getElementById('etf-allocation-title').textContent = title;
    draw_legend(allocation);
    document.getElementById('etf-allocation-empty').classList.toggle('invisible', allocation.length > 0);

    allocation_chart = new Chart(document.getElementById('etfAllocationChart'), {
        type: 'doughnut',
        data: {
            labels: allocation.map(item => item.name),
            datasets: [{
                data: allocation.map(item => item.percentage),
                backgroundColor: SLICE_COLORS,
                borderWidth: 1,
                borderColor: '#16161a'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { autoPadding: false, padding: DOUGHNUT_PADDING },
            cutout: '82%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#12161f',
                    titleColor: '#f8fafc',
                    bodyColor: '#34d399',
                    borderColor: '#1e2638',
                    borderWidth: 1
                }
            }
        }
    });
}

//allocation of the etf by country or by sector, chosen with the selector on the top right
export function generate_etf_pie_chart(container_id, etf_data) {
    const container = document.getElementById(container_id);
    const views = {
        country: () => draw_allocation('Country allocation', etf_data.countries),
        sector: () => draw_allocation('Sector allocation', etf_data.sectors)
    };

    const buttons = container.querySelectorAll('.pill-btn');
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            buttons.forEach(btn => btn.classList.toggle('active', btn === button));
            views[button.dataset.view]();
        });
    });

    //the countries are not available for the etfs about a single country (e.g. S&P 500)
    const first_view = etf_data.countries.length === 0 && etf_data.sectors.length > 0 ? 'sector' : 'country';
    container.querySelector(`.pill-btn[data-view="${first_view}"]`).click();
}
