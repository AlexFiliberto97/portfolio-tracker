import { CHART_LAYOUT, chart_title, chart_x_axis, chart_y_axis, axis_arrows_plugin } from './chart_common.js';

const POSITIVE_COLOR = 'rgba(16, 185, 129, 0.85)';
const NEGATIVE_COLOR = 'rgba(244, 63, 94, 0.85)';

function format_return(value) {
    return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

//dashed line at 0, between the positive and the negative months
const zero_line_plugin = {
    id: 'zeroLine',
    beforeDatasetsDraw(chart) {
        const { ctx, chartArea: { left, right }, scales: { y } } = chart;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(left, y.getPixelForValue(0));
        ctx.lineTo(right, y.getPixelForValue(0));
        ctx.stroke();
        ctx.restore();
    }
};

//average return of each month of the year
export function generate_seasonality_chart(seasonality) {
    const years = Math.max(...seasonality.years);

    new Chart(document.getElementById('seasonalityChartCanvas'), {
        type: 'bar',
        data: {
            labels: seasonality.labels,
            datasets: [{
                data: seasonality.values,
                backgroundColor: seasonality.values.map((value) => value >= 0 ? POSITIVE_COLOR : NEGATIVE_COLOR),
                borderRadius: 4,
                barPercentage: 0.7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: CHART_LAYOUT,
            plugins: {
                title: chart_title(`Seasonality (${years} years average)`),
                legend: { display: false },
                tooltip: {
                    displayColors: false,
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#9ca3af',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderWidth: 1,
                    padding: 10,
                    titleFont: { family: 'Space Grotesk' },
                    bodyFont: { family: 'Space Grotesk', weight: 'bold' },
                    callbacks: {
                        label: ({ raw, dataIndex }) => [
                            `Average: ${format_return(raw)}`,
                            `Positive: ${seasonality.positive_years[dataIndex]} years out of ${seasonality.years[dataIndex]}`
                        ]
                    }
                }
            },
            scales: {
                x: chart_x_axis(),
                y: chart_y_axis((value) => `${Number(value.toFixed(2))}%`)
            }
        },
        plugins: [zero_line_plugin, axis_arrows_plugin()]
    });
}
