import { CHART_LAYOUT, chart_title, chart_x_axis, chart_y_axis, axis_arrows_plugin } from './chart_common.js';

export function generate_dividends_chart(labels, values) {
    const canvas = document.getElementById('dividendsChartCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    //const labels = ?.labels || ['2023', '2024', '2025', '2026'];
    //const values = dividendsData?.values || [3.10, 3.40, 3.65, 3.84];

    new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Dividend',
                    data: values,
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    borderRadius: 4,
                    barPercentage: 0.6,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: CHART_LAYOUT,
            plugins: {
                title: chart_title('Dividends'),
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
                        title: (ctx) => `${ctx[0].label}`,
                        label: (ctx) => ` Dividend: ${ctx.raw.toFixed(2)}`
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