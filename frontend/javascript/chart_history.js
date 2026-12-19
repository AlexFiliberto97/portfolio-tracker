import { CHART_LAYOUT, chart_title, chart_x_axis, chart_y_axis, axis_arrows_plugin } from './chart_common.js';

//e.g. "Dec 19, 2026"
function format_date(date) {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

//single line chart with the weekly history of a value (dominance, ETH/BTC)
//history: {dates, values}, with ISO days as dates (e.g. "2026-12-19")
//rgb: color of the line, e.g. "247, 147, 26"
//format_label / format_value: functions used to print the y axis labels and the value in the tooltip
export function generate_history_chart({ canvas_id, title, history, rgb, format_label, format_value, y_options = {} }) {
    const { dates, values } = history;
    const color = `rgb(${rgb})`;
    const get_year = (index) => dates[index].slice(0, 4);

    //only the first date of each year has a label on the x axis (the first year is skipped, as it's incomplete)
    const x_axis = chart_x_axis();
    x_axis.ticks.autoSkip = false;
    x_axis.ticks.callback = (_, index) => index > 0 && get_year(index) !== get_year(index - 1) ? get_year(index) : null;

    new Chart(document.getElementById(canvas_id), {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: title,
                    data: values,
                    borderColor: color,
                    backgroundColor: `rgba(${rgb}, 0.18)`,
                    borderWidth: 2,
                    fill: true,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointHoverBackgroundColor: color,
                    tension: 0.1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            layout: CHART_LAYOUT,
            plugins: {
                title: chart_title(title),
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
                        title: (items) => format_date(items[0].label),
                        label: (item) => format_value(item.parsed.y)
                    }
                }
            },
            scales: {
                x: x_axis,
                y: chart_y_axis(format_label, { min: 0, ...y_options })
            }
        },
        plugins: [axis_arrows_plugin()]
    });
}
