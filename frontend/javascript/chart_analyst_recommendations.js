export async function generate_analyst_recommendation_chart(labels, strongSell, sell, hold, buy, strongBuy) {
    const ctxRec = document.getElementById('analystRecChart').getContext('2d');

    const analystRecChart = new Chart(ctxRec, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Strong Sell',
                    data: strongSell,
                    backgroundColor: '#9f1239',
                    borderRadius: { bottomLeft: 6, bottomRight: 6 },
                    categoryPercentage: 0.55,
                    barPercentage: 0.8
                },
                {
                    label: 'Sell',
                    data: sell,
                    backgroundColor: '#f43f5e',
                    borderRadius: 0,
                    categoryPercentage: 0.55,
                    barPercentage: 0.8
                },
                {
                    label: 'Hold',
                    data: hold,
                    backgroundColor: '#eab308',
                    borderRadius: 0,
                    categoryPercentage: 0.55,
                    barPercentage: 0.8
                },
                {
                    label: 'Buy',
                    data: buy,
                    backgroundColor: '#84cc16',
                    borderRadius: 0,
                    categoryPercentage: 0.55,
                    barPercentage: 0.8
                },
                {
                    label: 'Strong Buy',
                    data: strongBuy,
                    backgroundColor: '#10b981',
                    borderRadius: { topLeft: 6, topRight: 6 },
                    categoryPercentage: 0.55,
                    barPercentage: 0.8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { right: 25, top: 0, left: 10, bottom: 0 }
            },
            scales: {
                x: {
                    stacked: true,
                    border: { display: true, color: '#ffffff', width: 2 },
                    grid: { display: false },
                    ticks: {
                        color: '#ffffff',
                        font: { family: 'Space Grotesk', size: 12, weight: '700' },
                        padding: 8
                    }
                },
                y: {
                    stacked: true,
                    display: false
                }
            },
            plugins: {
                title: {
                    display: true,
                    text: 'ANALYST RECOMMENDATIONS',
                    align: 'center',
                    color: '#ffffff',
                    font: { family: 'Space Grotesk', size: 13, weight: '700' },
                    padding: { top: 0, bottom: 12 }
                },
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#9ca3af',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}`
                    }
                }
            }
        },
        plugins: [
            {
                id: 'xAxisArrowAndLabels',
                afterDatasetsDraw(chart) {
                    const { ctx, chartArea, scales: { x } } = chart;

                    ctx.save();
                    ctx.font = '700 11px "Space Grotesk", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';

                    const numBars = chart.data.labels.length;
                    const datasets = chart.data.datasets;

                    for (let barIdx = 0; barIdx < numBars; barIdx++) {
                        let total = 0;
                        let topY = Infinity;

                        datasets.forEach((dataset, dsIdx) => {
                            const meta = chart.getDatasetMeta(dsIdx);
                            const element = meta.data[barIdx];
                            const val = dataset.data[barIdx];

                            if (val > 0 && element) {
                                total += val;
                                if (element.y < topY) topY = element.y;

                                if (element.height > 14) {
                                    ctx.fillStyle = '#16161a';
                                    ctx.fillText(val, element.x, element.y + (element.height / 2));
                                }
                            }
                        });

                        if (total > 0 && topY !== Infinity) {
                            ctx.fillStyle = '#ffffff';
                            ctx.fillText(total, x.getPixelForValue(barIdx), topY - 10);
                        }
                    }
                    ctx.restore();

                    const yBottom = chartArea.bottom;
                    const xEnd = chartArea.right;

                    ctx.save();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.moveTo(xEnd - 2, yBottom - 6);
                    ctx.lineTo(xEnd + 10, yBottom);
                    ctx.lineTo(xEnd - 2, yBottom + 6);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                }
            }
        ]
    });
}