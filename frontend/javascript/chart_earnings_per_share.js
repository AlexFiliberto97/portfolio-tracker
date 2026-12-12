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
            layout: {
                padding: { right: 25, top: 10, left: 10, bottom: 10 }
            },
            plugins: {
                title: {
                    display: true,
                    text: 'EARNINGS PER SHARE',
                    align: 'center',
                    color: '#ffffff',
                    font: { family: 'Space Grotesk', size: 13, weight: '700' },
                    padding: { top: 0, bottom: 12 }
                },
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
                x: {
                    border: { display: true, color: '#ffffff', width: 2 },
                    grid: { display: false },
                    ticks: {
                        font: { family: 'Space Grotesk', size: 11, weight: '600' },
                        padding: 8,
                        color: '#9ca3af'
                    }
                },
                y: {
                    border: { display: true, color: '#ffffff', width: 2 },
                    grid: { display: false },
                    ticks: {
                        color: '#9ca3af',
                        font: { family: 'Space Grotesk', size: 11 },
                        callback: (val) => val.toFixed(2)
                    }
                }
            }
        },
        plugins: [
            {
                id: 'epsAxesArrows',
                afterDraw(chart) {
                    const { ctx, chartArea } = chart;
                    const xLeft = chartArea.left;
                    const xEnd = chartArea.right;
                    const yBottom = chartArea.bottom;
                    const yTop = chartArea.top;

                    ctx.save();
                    ctx.fillStyle = '#ffffff';

                    ctx.beginPath();
                    ctx.moveTo(xEnd - 2, yBottom - 6);
                    ctx.lineTo(xEnd + 10, yBottom);
                    ctx.lineTo(xEnd - 2, yBottom + 6);
                    ctx.closePath();
                    ctx.fill();

                    ctx.beginPath();
                    ctx.moveTo(xLeft - 6, yTop + 2);
                    ctx.lineTo(xLeft, yTop - 10);
                    ctx.lineTo(xLeft + 6, yTop + 2);
                    ctx.closePath();
                    ctx.fill();

                    ctx.restore();
                }
            }
        ]
    });
}