import { format_price } from './format_price.js';

//gradient border
function getBorderGradient(chart, startPrice) {
    const { ctx, chartArea, scales: { y } } = chart;
    if (!chartArea) return '#10b981';

    const { top, bottom } = chartArea;
    const baselineY = y.getPixelForValue(startPrice);

    let stop = (baselineY - top) / (bottom - top);
    stop = Math.max(0, Math.min(1, stop));

    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, '#10b981');
    gradient.addColorStop(stop, '#10b981');
    gradient.addColorStop(stop, '#ef4444');
    gradient.addColorStop(1, '#ef4444');
    return gradient;
}

//gradient function
function getFillGradient(chart, startPrice) {
    const { ctx, chartArea, scales: { y } } = chart;
    if (!chartArea) return 'transparent';

    const { top, bottom } = chartArea;
    const baselineY = y.getPixelForValue(startPrice);

    let stop = (baselineY - top) / (bottom - top);
    stop = Math.max(0, Math.min(1, stop));

    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
    gradient.addColorStop(stop, 'rgba(16, 185, 129, 0.0)');
    gradient.addColorStop(stop, 'rgba(239, 68, 68, 0.0)');
    gradient.addColorStop(1, 'rgba(239, 68, 68, 0.2)');
    return gradient;
}

const INVESTED_COLOR = '#3b82f6';

//generate chart
//the last parameters are only used by the portfolios:
//changes: percentages shown in the tooltip, instead of the change from the first price
//invested: money invested in each moment, shown in the tooltip and (if show_invested is true) as a second line
export async function generate_price_chart(labels, prices, volumes, tooltip_labels, { changes = null, invested = null, show_invested = false } = {}) {

    //baseline price
    const startPrice = prices[0];
    const AXIS_COLOR = '#e5e7eb';

    //axis arrows plugin
    const axisArrowsPlugin = {
        id: 'axisArrows',
        afterDraw(chart) {
            const { ctx, chartArea: { left, right, top, bottom } } = chart;
            ctx.save();
            ctx.fillStyle = AXIS_COLOR;

            //X axis arrow
            ctx.beginPath();
            ctx.moveTo(right + 8, bottom);
            ctx.lineTo(right - 2, bottom - 5);
            ctx.lineTo(right - 2, bottom + 5);
            ctx.closePath();
            ctx.fill();

            //Y axis arrow
            ctx.beginPath();
            ctx.moveTo(left, top - 8);
            ctx.lineTo(left - 5, top + 2);
            ctx.lineTo(left + 5, top + 2);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        }
    };

    //baseline row plugin
    const baselinePlugin = {
        id: 'baselineLine',
        beforeDraw(chart) {
            const { ctx, chartArea: { left, right }, scales: { y } } = chart;
            const yPos = y.getPixelForValue(startPrice);
            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(229, 231, 235, 0.35)';
            ctx.moveTo(left, yPos);
            ctx.lineTo(right, yPos);
            ctx.stroke();
            ctx.restore();
        }
    };

    //dynamic tooltip plugin
    const crosshairPlugin = {
        id: 'crosshair',
        afterDraw(chart) {

            const tooltipEl = document.getElementById('price-chart-tooltip');
            const activeElements = chart.getActiveElements();
            if (!activeElements || activeElements.length === 0) {
                if (tooltipEl) tooltipEl.style.display = 'none';
                return;
            }

            const { ctx, chartArea: { left, right, top, bottom } } = chart;
            const activePoint = activeElements[0];
            const index = activePoint.index;
            const metaPrice = chart.getDatasetMeta(0);
            const priceElement = metaPrice.data[index];
            if (!priceElement) return;
            const x = priceElement.x;
            const y = priceElement.y;
            const priceValue = chart.data.datasets[0].data[index];
            const isPositive = priceValue >= startPrice;
            const accentColor = isPositive ? '#10b981' : '#ef4444';
            const glowColor = isPositive ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)';
            const lineStroke = isPositive ? 'rgba(16, 185, 129, 0.45)' : 'rgba(239, 68, 68, 0.45)';
            ctx.save();

            //dotted vertical line
            ctx.beginPath();
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1;
            ctx.strokeStyle = lineStroke;
            ctx.moveTo(x, top);
            ctx.lineTo(x, bottom);
            ctx.stroke();
            ctx.setLineDash([]);

            //price point on chart
            ctx.beginPath();
            ctx.arc(x, y, 7, 0, 2 * Math.PI);
            ctx.fillStyle = glowColor;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(x, y, 4, 0, 2 * Math.PI);
            ctx.fillStyle = accentColor;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.restore();

            //tooltip badge
            if (tooltipEl) {
                const diffPercent = (changes ? changes[index] : ((priceValue - startPrice) / startPrice) * 100).toFixed(2);
                const sign = diffPercent >= 0 ? '+' : '';
                const formattedPrice = format_price(priceValue);

                tooltipEl.innerHTML = `${tooltip_labels[index]} &nbsp;&bull;&nbsp; <span style="color: ${accentColor};">${formattedPrice} (${sign}${diffPercent}%)</span>`;
                if (invested) tooltipEl.innerHTML += ` &nbsp;&bull;&nbsp; <span style="color: ${INVESTED_COLOR};">Invested ${format_price(invested[index])}</span>`;
                tooltipEl.style.borderColor = accentColor;
                tooltipEl.style.display = 'block';

                const halfWidth = tooltipEl.offsetWidth / 2;
                let posX = x;
                if (posX - halfWidth < left + 5) posX = left + 5 + halfWidth;
                if (posX + halfWidth > right - 5) posX = right - 5 - halfWidth;

                tooltipEl.style.left = posX + 'px';
                tooltipEl.style.top = (top + 6) + 'px';
            }
        }
    };

    //if the chart already exists should be destroyed
    const existingChart = Chart.getChart('financialChart');
    if (existingChart) {
        existingChart.destroy();
    }

    const ctx = document.getElementById('financialChart').getContext('2d');
    const maxVolume = Math.max(...volumes);

    //building the chart
    const chart = new Chart(ctx, {
        data: {
            labels: labels,
            datasets: [

                //price line
                {
                    type: 'line',
                    label: 'price',
                    data: prices,
                    borderColor: (context) => getBorderGradient(context.chart, startPrice),
                    backgroundColor: (context) => getFillGradient(context.chart, startPrice),
                    fill: true,
                    tension: 0.3,
                    pointRadius: 0,
                    pointHoverRadius: 0,
                    hitRadius: 0,
                    yAxisID: 'y'
                },

                //volumes
                {
                    type: 'bar',
                    label: 'Volume',
                    data: volumes,
                    backgroundColor: 'rgba(229, 231, 235, 0.25)',
                    borderWidth: 0,
                    barPercentage: 0.85,
                    yAxisID: 'yVolume'
                },

                //money invested
                ...(show_invested ? [{
                    type: 'line',
                    label: 'invested',
                    data: invested,
                    borderColor: INVESTED_COLOR,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 0,
                    hitRadius: 0,
                    yAxisID: 'y'
                }] : [])
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            layout: {
                padding: { left: 8, right: 18, top: 12, bottom: 0 } // Leggero spazio laterale aggiunto
            },
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false }
            },
            scales: {
                y: {
                    display: true,
                    border: {
                        color: AXIS_COLOR,
                        width: 2
                    },
                    grid: { display: false },
                    ticks: {
                        color: AXIS_COLOR,
                        font: { size: 10 },
                        callback: function(value, index, ticks) {
                            if (index === 0 || index === ticks.length - 1) {
                                return '';
                            }
                            return Math.abs(value) < 1 ? format_price(value) : value.toLocaleString('en-EN');
                        }
                    }
                },
                yVolume: {
                    display: false,
                    grid: { display: false },
                    position: 'right',
                    max: maxVolume * 3.5
                },
                x: {
                    offset: true, // <-- Impostato a true per centrare e staccare le etichette dai bordi
                    border: {
                        color: AXIS_COLOR,
                        width: 2
                    },
                    grid: { display: false },
                    ticks: {
                        color: AXIS_COLOR,
                        maxTicksLimit: 8,
                        font: { size: 10 },
                        callback: function(val, index) {
                            if (index === 0) return '';
                            return this.getLabelForValue(val);
                        }
                    }
                }
            }
        },
        plugins: [axisArrowsPlugin, baselinePlugin, crosshairPlugin]
    });

    document.getElementById('financialChart').addEventListener('mouseleave', () => {
        const tooltipEl = document.getElementById('price-chart-tooltip');
        if (tooltipEl) tooltipEl.style.display = 'none';
    });
}