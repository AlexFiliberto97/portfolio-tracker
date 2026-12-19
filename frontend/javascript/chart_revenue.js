import { CHART_LAYOUT, chart_title, chart_x_axis, chart_y_axis, axis_arrows_plugin } from './chart_common.js';

// Variabile globale del modulo per tracciare l'istanza attiva del grafico
let currentRevenueChart = null;

export async function generate_revenue_chart(labels, revenue, net_income, unit) {
    // 1. Se esiste già un grafico precedente, distruggilo per liberare il canvas
    if (currentRevenueChart) {
        currentRevenueChart.destroy();
    }

    // Invertiamo gli array per l'ordine cronologico corretto
    const revLabels = [...labels].reverse();
    const revRevenue = [...revenue].reverse();
    const revNetIncome = [...net_income].reverse();

    const ctx = document.getElementById('revenueChart').getContext('2d');

    // 2. Creiamo il nuovo grafico e salviamo l'istanza nella variabile
    currentRevenueChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: revLabels,
            datasets: [
                {
                    label: 'Revenue',
                    data: revRevenue,
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    borderRadius: 4
                },
                {
                    label: 'Net Income',
                    data: revNetIncome,
                    backgroundColor: 'rgba(59, 130, 246, 0.85)',
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: CHART_LAYOUT,
            plugins: {
                title: chart_title('Revenue vs net income'),
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#9ca3af',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderWidth: 1,
                    padding: 10,
                    titleFont: { family: 'Space Grotesk' },
                    bodyFont: { family: 'Space Grotesk', weight: 'bold' },
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}${unit}`
                    }
                }
            },
            scales: {
                x: chart_x_axis(),
                y: chart_y_axis((value) => value + unit)
            }
        },
        plugins: [axis_arrows_plugin()]
    });
}