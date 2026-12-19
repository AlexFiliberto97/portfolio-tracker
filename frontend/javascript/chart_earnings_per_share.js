import { CHART_LAYOUT, chart_title, chart_x_axis, chart_y_axis, axis_arrows_plugin } from './chart_common.js';

export async function generate_earnings_per_share_chart(labels, actual, estimate) {
    const ctxEps = document.getElementById('epsSurpriseChart').getContext('2d');

    const actualData = actual || [];
    const estimateData = estimate || [];

    const pointColors = actualData.map((act, index) => {
        if (act === null || act === undefined) return 'transparent';
        const est = estimateData[index] ?? 0;
        return act >= est ? '#10b981' : '#f43f5e';
    });

    const epsSurpriseChart = new Chart(ctxEps, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Actual',
                    data: actualData,
                    showLine: false,
                    pointBackgroundColor: pointColors,
                    pointBorderColor: pointColors,
                    pointRadius: 9,
                    pointHoverRadius: 11
                },
                {
                    label: 'Estimate',
                    data: estimateData,
                    showLine: false,
                    pointBackgroundColor: '#16161a',
                    pointBorderColor: '#64748b',
                    pointBorderWidth: 2,
                    pointRadius: 9,
                    pointHoverRadius: 11
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'nearest',
                intersect: true
            },
            layout: CHART_LAYOUT,
            plugins: {
                title: chart_title('Earnings per share'),
                legend: { display: false },
                tooltip: {
                    position: 'nearest',
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#9ca3af',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderWidth: 1,
                    padding: 10,
                    displayColors: false,
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}`
                    }
                }
            },
            scales: {
                x: chart_x_axis(),
                y: chart_y_axis((value) => value.toFixed(2))
            }
        },
        plugins: [axis_arrows_plugin()]
    });
}