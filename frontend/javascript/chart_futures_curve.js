import { CHART_LAYOUT, chart_title, chart_x_axis, chart_y_axis, axis_arrows_plugin } from './chart_common.js';
import { format_price } from './format_price.js';

const LINE_RGB = '59, 130, 246';

//e.g. "Mar 2027" -> "Mar 27"
function shorten_label(label) {
    return label.replace(/ \d\d/, ' ');
}

//price of the contracts with delivery in the next months
//curve: {labels, values}, with a label for each month and null as value of the months without a contract
export function generate_futures_curve_chart(curve) {
    const first_price = curve.values[0];
    const x_axis = chart_x_axis();
    x_axis.ticks.callback = (_, index) => shorten_label(curve.labels[index]);
    x_axis.ticks.autoSkipPadding = 18;

    new Chart(document.getElementById('futuresCurveCanvas'), {
        type: 'line',
        data: {
            labels: curve.labels,
            datasets: [{
                data: curve.values,
                borderColor: `rgb(${LINE_RGB})`,
                backgroundColor: `rgba(${LINE_RGB}, 0.18)`,
                borderWidth: 2,
                fill: true,
                spanGaps: true,
                pointRadius: 3,
                pointHoverRadius: 5,
                pointBackgroundColor: `rgb(${LINE_RGB})`,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'nearest', axis: 'x', intersect: false },
            layout: CHART_LAYOUT,
            plugins: {
                title: chart_title('Futures curve'),
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#9ca3af',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderWidth: 1,
                    padding: 10,
                    displayColors: false,
                    titleFont: { family: 'Space Grotesk' },
                    bodyFont: { family: 'Space Grotesk', weight: 'bold' },
                    callbacks: {
                        //difference from the nearest contract
                        label: ({ raw, dataIndex }) => {
                            const change = (raw / first_price - 1) * 100;
                            const change_text = dataIndex > 0 ? ` (${change >= 0 ? '+' : ''}${change.toFixed(2)}%)` : '';
                            return format_price(raw) + change_text;
                        }
                    }
                }
            },
            scales: {
                x: x_axis,
                y: chart_y_axis((value) => value.toLocaleString('en-US'), { grace: '10%' })
            }
        },
        plugins: [axis_arrows_plugin()]
    });
}
