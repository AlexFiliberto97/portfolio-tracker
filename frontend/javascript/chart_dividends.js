export function generate_dividends_chart(labels, values) {
    const canvas = document.getElementById('dividendsChartCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    //const labels = ?.labels || ['2023', '2024', '2025', '2026'];
    //const values = dividendsData?.values || [3.10, 3.40, 3.65, 3.84];

    const vibrantColors = [
        'rgba(52, 211, 153, 0.85)',
        'rgba(96, 165, 250, 0.85)',
        'rgba(251, 191, 36, 0.85)',
        'rgba(248, 113, 113, 0.85)',
        'rgba(192, 132, 252, 0.85)',
        'rgba(244, 114, 182, 0.85)'
    ];

    const barColors = values.map((_, index) => vibrantColors[index % vibrantColors.length]);

    new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Dividend',
                    data: values,
                    backgroundColor: barColors,
                    borderRadius: 4,
                    barPercentage: 0.6,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { right: 25, top: 10, left: 10, bottom: 10 }
            },
            plugins: {
                title: {
                    display: true,
                    text: 'DIVIDENDS',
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
                    titleFont: { family: 'Space Grotesk' },
                    bodyFont: { family: 'Space Grotesk', weight: 'bold' },
                    callbacks: {
                        title: (ctx) => `${ctx[0].label}`,
                        label: (ctx) => ` Dividend: ${ctx.raw.toFixed(2)}`
                    }
                }
            },
            scales: {
                x: {
                    border: { display: true, color: '#ffffff', width: 2 },
                    grid: { display: false },
                    ticks: {
                        color: '#9ca3af',
                        font: { family: 'Space Grotesk', size: 11 }
                    }
                },
                y: {
                    border: { display: true, color: '#ffffff', width: 2 },
                    grid: { display: false },
                    ticks: {
                        color: '#9ca3af',
                        font: { family: 'Space Grotesk', size: 11 },
                        callback: function(value) {
                            return value.toFixed(2);
                        }
                    }
                }
            }
        },
        plugins: [{
            id: 'dividendsAxisArrows',
            afterDraw(chart) {
                const { ctx, chartArea } = chart;

                ctx.save();
                ctx.fillStyle = '#ffffff';

                const xEnd = chartArea.right;
                const yBottom = chartArea.bottom;
                ctx.beginPath();
                ctx.moveTo(xEnd - 2, yBottom - 6);
                ctx.lineTo(xEnd + 10, yBottom);
                ctx.lineTo(xEnd - 2, yBottom + 6);
                ctx.closePath();
                ctx.fill();

                const xLeft = chartArea.left;
                const yTop = chartArea.top;
                ctx.beginPath();
                ctx.moveTo(xLeft - 6, yTop + 2);
                ctx.lineTo(xLeft, yTop - 10);
                ctx.lineTo(xLeft + 6, yTop + 2);
                ctx.closePath();
                ctx.fill();

                ctx.restore();
            }
        }]
    });
}