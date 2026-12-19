import { CHART_LAYOUT, chart_title, chart_x_axis, chart_y_axis, axis_arrows_plugin } from './chart_common.js';

export async function generate_rainbow_chart(bands, actual_price, dates) {
    const canvas = document.getElementById('rainbowChartCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Nomi e colori delle 9 fasce (devono corrispondere all'array usato nei datasets)
    const bandInfo = [
        { name: 'Maximum accumulation', color: 'rgba(37, 99, 235, 0.85)' },   // Blu
        { name: 'Buy zone (low)', color: 'rgba(14, 165, 233, 0.85)' },        // Azzurro
        { name: 'Buy zone', color: 'rgba(20, 184, 166, 0.85)' },              // Ciano
        { name: 'HODL (accumulation)', color: 'rgba(34, 197, 94, 0.85)' },    // Verde
        { name: 'Fair value (low)', color: 'rgba(163, 230, 53, 0.85)' },      // Verde chiaro
        { name: 'Fair value (mid)', color: 'rgba(250, 204, 21, 0.85)' },      // Giallo
        { name: 'Fair value (high)', color: 'rgba(251, 146, 60, 0.85)' },     // Arancione
        { name: 'Light sell zone', color: 'rgba(249, 88, 22, 0.85)' },        // Arancione scuro
        { name: 'Bubble territory', color: 'rgba(220, 38, 38, 0.85)' }        // Rosso
    ];

    // Fascia in cui si trova il prezzo in un dato giorno (sotto l'arcobaleno vale la prima, sopra l'ultima)
    function get_price_band(index) {
        const bands_below = bandInfo.filter((_, i) => bands[`band_${i + 1}`][index] < actual_price[index]).length;
        return bandInfo[Math.min(bands_below, bandInfo.length - 1)];
    }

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
            pointHoverRadius: 0,
            tension: 0.1
        });
    }

    // 2. Linea principale del prezzo reale di BTC
    datasets.push({
        label: 'Price',
        data: actual_price,
        borderColor: '#ffffff',
        borderWidth: 2,
        order: -1,     // sopra alle fasce
        fill: false,
        pointRadius: 0,
        tension: 0.1
    });

    // Ombra scura dietro alla linea del prezzo, per staccarla dai colori chiari
    const price_shadow_plugin = {
        id: 'priceShadow',
        beforeDatasetDraw(chart, args) {
            if (args.index !== datasets.length - 1) return;
            chart.ctx.save();
            chart.ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
            chart.ctx.shadowBlur = 5;
        },
        afterDatasetDraw(chart, args) {
            if (args.index === datasets.length - 1) chart.ctx.restore();
        }
    };

    const x_axis = chart_x_axis();
    x_axis.ticks.maxTicksLimit = 12;
    x_axis.ticks.callback = function(value, index) {
        return index === 0 ? '' : this.getLabelForValue(value);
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
        plugins: [axis_arrows_plugin(), price_shadow_plugin],
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: CHART_LAYOUT,
            scales: {
                x: x_axis,
                y: chart_y_axis((value) => value.toLocaleString('en-US'), { type: 'logarithmic' })
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    filter: (item) => item.datasetIndex === datasets.length - 1,   // solo il prezzo, non le fasce
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#9ca3af',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.15)',
                    borderWidth: 1,
                    padding: 10,
                    titleFont: { family: 'Space Grotesk' },
                    bodyFont: { family: 'Space Grotesk', weight: 'bold' },
                    boxWidth: 8,
                    boxHeight: 8,
                    boxPadding: 4,
                    callbacks: {
                        beforeBody: (items) => items.length
                            ? items[0].parsed.y.toLocaleString('en-US', { maximumFractionDigits: 0 })
                            : '',
                        label: (item) => get_price_band(item.dataIndex).name,
                        labelColor: (item) => {
                            const color = get_price_band(item.dataIndex).color;
                            return { backgroundColor: color, borderColor: color };
                        }
                    }
                },
                title: chart_title('Rainbow chart')
            }
        }
    });
}