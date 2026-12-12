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
            layout: {
                padding: { right: 25, top: 10, left: 10, bottom: 10 }
            },
            plugins: {
                title: {
                    display: true,
                    text: 'REVENUE VS NET INCOME',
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
                        label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}${unit}`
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
                            return value + unit;
                        }
                    }
                }
            }
        },
        plugins: [{
            id: 'financialsAxisArrows',
            afterDraw(chart) {
                const { ctx, chartArea } = chart;

                ctx.save();
                ctx.fillStyle = '#ffffff';

                // Freccia asse X (destra)
                const xEnd = chartArea.right;
                const yBottom = chartArea.bottom;
                ctx.beginPath();
                ctx.moveTo(xEnd - 2, yBottom - 6);
                ctx.lineTo(xEnd + 10, yBottom);
                ctx.lineTo(xEnd - 2, yBottom + 6);
                ctx.closePath();
                ctx.fill();

                // Freccia asse Y (alto)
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