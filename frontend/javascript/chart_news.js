//time elapsed since the news was published (e.g. "5h ago"), or the date if it's older than a week
function format_news_date(timestamp) {
    const date = new Date(timestamp);
    if (!timestamp || isNaN(date)) return '';

    const minutes = Math.max(0, Math.floor((Date.now() - date) / 60000));
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
    if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / (60 * 24))}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function is_web_url(url) {
    return /^https?:\/\//i.test(url || '');
}

function create_element(tag, class_name, text = '') {
    const element = document.createElement(tag);
    element.className = class_name;
    element.textContent = text;
    return element;
}

//news come from external sources: they are always added as text, never as html
function create_news_item(news) {
    const item = create_element('a', 'news-item');
    item.target = '_blank';
    item.rel = 'noopener';
    item.title = news.title;
    if (is_web_url(news.link)) item.href = news.link;

    const thumb = create_element('div', 'news-thumb');
    if (is_web_url(news.thumbnail)) thumb.style.backgroundImage = `url(${JSON.stringify(news.thumbnail)})`;
    else thumb.textContent = (news.publisher || '').charAt(0);   //no image: initial of the publisher

    const content = create_element('div', 'news-content');
    const meta = [news.publisher, format_news_date(news.timestamp)].filter(Boolean).join(' • ');
    content.append(
        create_element('div', 'news-headline', news.title),
        create_element('div', 'news-meta', meta)
    );

    item.append(thumb, content);
    return item;
}

export function generate_news_chart(news_data) {
    const items = news_data.length > 0
        ? news_data.map(create_news_item)
        : [create_element('div', 'card-empty', 'No news available')];
    document.getElementById('news-list').replaceChildren(...items);
}
