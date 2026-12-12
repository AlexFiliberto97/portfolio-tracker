export function generate_news_chart(newsData) {
    const container = document.getElementById('news-list');

    if (!container) {
        console.error('Container con ID "news-list" non trovato.');
        return;
    }

    // Pulisce il contenitore prima di inserire i nuovi dati
    container.innerHTML = '';

    if (!newsData || newsData.length === 0) {
        container.innerHTML = '<p class="news-empty">Nessuna notizia disponibile al momento.</p>';
        return;
    }

    // Genera l'HTML per ogni notizia rispettando la struttura richiesta
    container.innerHTML = newsData.map(item => {
        const thumbUrl = item.thumbnail || 'https://placehold.co/50x50/333/fff';
        const publisher = item.publisher || 'Fonte sconosciuta';
        const dateStr = item.published_date || '';
        const title = item.title || 'Senza titolo';
        const link = item.link || '#';

        return `
            <a href="${link}" target="_blank" class="news-item">
                <div class="news-thumb" style="background-image: url('${thumbUrl}');"></div>
                <div class="news-content">
                    <div class="news-headline">${title}</div>
                    <div class="news-meta">${publisher} • ${dateStr}</div>
                </div>
            </a>
        `;
    }).join('');
}