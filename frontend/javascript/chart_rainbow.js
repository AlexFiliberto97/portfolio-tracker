export async function generate_rainbow_chart(bands, actual_price, dates) {
    const canvas = document.getElementById('rainbowChartCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Nomi e colori delle 9 fasce (devono corrispondere all'array usato nei datasets)
    const bandInfo = [
        { name: 'Massima Accumulazione', color: 'rgba(33, 150, 243, 0.35)' },   // Blu
        { name: 'Fascia di Acquisto (Bassa)', color: 'rgba(3, 169, 244, 0.35)' }, // Azzurro
        { name: 'Fascia di Acquisto', color: 'rgba(0, 188, 212, 0.35)' },         // Ciano
        { name: 'HODL (Zona di Accumulo)', color: 'rgba(76, 175, 80, 0.35)' },    // Verde
        { name: 'Fair Value (Basso)', color: 'rgba(139, 195, 74, 0.35)' },        // Verde chiaro
        { name: 'Fair Value (Medio)', color: 'rgba(255, 235, 59, 0.35)' },        // Giallo
        { name: 'Fair Value (Alto)', color: 'rgba(255, 152, 0, 0.35)' },          // Arancione
        { name: 'Zona di Vendita (Leggera)', color: 'rgba(255, 87, 34, 0.35)' },  // Arancione scuro
        { name: 'Territorio di Bolla', color: 'rgba(244, 67, 54, 0.35)' }         // Rosso
    ];

    const datasets = [];

    // 1. Creazione dei layer per le 9 fasce
    for (let i = 1; i <= 9; i++) {
        datasets.push({
            label: bandInfo[i-1].name, // Usiamo i nomi veri nel label
            data: bands[`band_${i}`],
            borderColor: 'transparent',
            backgroundColor: bandInfo[i-1].color,
            fill: i === 1 ? false : '-1',
            pointRadius: 0,
            tension: 0.1
        });
    }

    // 2. Linea principale del prezzo reale di BTC
    datasets.push({
        label: 'Prezzo Reale',
        data: actual_price,
        borderColor: '#ffffff',
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        tension: 0.1
    });

    // Plugin per le freccette
    const axisArrowsPlugin = {
        id: 'axisArrows',
        afterDraw(chart) {
            const ctx = chart.ctx;
            const area = chart.chartArea;
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            // Freccia Y
            ctx.beginPath();
            ctx.moveTo(area.left, area.top);
            ctx.lineTo(area.left - 4, area.top + 8);
            ctx.lineTo(area.left + 4, area.top + 8);
            ctx.closePath();
            ctx.fill();
            // Freccia X
            ctx.beginPath();
            ctx.moveTo(area.right, area.bottom);
            ctx.lineTo(area.right - 8, area.bottom - 4);
            ctx.lineTo(area.right - 8, area.bottom + 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    };

    if (window.myRainbowChart instanceof Chart) {
        window.myRainbowChart.destroy();
    }

    // 3. Renderizzazione del grafico con tooltip personalizzato
    window.myRainbowChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: datasets
        },
        plugins: [axisArrowsPlugin],
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { display: false },
                    border: { color: '#ffffff', width: 1.5 },
                    ticks: {
                        color: '#ffffff',
                        maxTicksLimit: 12,
                        callback: function(value, index) {
                            if (index === 0) return '';
                            return this.getLabelForValue(value);
                        }
                    }
                },
                y: {
                    type: 'logarithmic',
                    grid: { display: false },
                    border: { color: '#ffffff', width: 1.5 },
                    ticks: {
                        color: '#ffffff',
                        callback: function(value) {
                            return value.toLocaleString();
                        }
                    }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    enabled: true,
                    mode: 'index',
                    intersect: false,
                    position: 'average', // Migliore posizionamento con molti dati
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 1,
                    // Abilita l'HTML nel tooltip per personalizzare la visualizzazione
                    usePointStyle: true, // Usa pallini colorati davanti al testo
                    callbacks: {
                        title: function(context) {
                            return `Anno: ${context[0].label}`;
                        },
                        label: function(context) {
                            // Formattazione personalizzata per ogni riga del tooltip
                            const label = context.dataset.label || '';
                            const value = context.parsed.y.toLocaleString();

                            // Se è il prezzo reale, mettiamolo in evidenza (grassetto)
                            if (label === 'Prezzo Reale') {
                                return `\u25cf Prezzo Reale: ${value}`; // \u25cf è un pallino pieno Unicode
                            }

                            // Per le fasce, mostriamo solo nome e valore
                            return `\u25cf ${label}: ${value}`;
                        },
                        // Ordiniamo il tooltip: prima il prezzo reale, poi le fasce dalla 9 alla 1
                        itemSort: function(a, b) {
                            // Mette 'Prezzo Reale' sempre in cima
                            if (a.dataset.label === 'Prezzo Reale') return -1;
                            if (b.dataset.label === 'Prezzo Reale') return 1;
                            // Ordina le fasce in modo decrescente (9, 8, 7...)
                            return b.datasetIndex - a.datasetIndex;
                        }
                    }
                },
                title: {
                    display: true,
                    text: 'BITCOIN RAINBOW CHART',
                    color: '#ffffff',
                    font: { size: 14, weight: 'bold' },
                    padding: { top: 10, bottom: 20 }
                }
            }
        }
    });
}