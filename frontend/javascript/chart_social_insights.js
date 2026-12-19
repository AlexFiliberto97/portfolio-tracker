function create_element(tag, class_name, text = '') {
    const element = document.createElement(tag);
    element.className = class_name;
    element.textContent = text;
    return element;
}

//css class with the color of a value: green if positive, red if negative
function get_sign_class(value) {
    if (value > 0) return 'social-positive';
    if (value < 0) return 'social-negative';
    return 'social-neutral';
}

//sentiment score with a rising or falling arrow on its left
function create_score(class_name, sentiment) {
    const score = create_element('span', `${class_name} ${get_sign_class(sentiment)}`);
    if (sentiment) score.append(create_element('span', `social-trend ${sentiment > 0 ? 'social-trend-up' : 'social-trend-down'}`));
    score.append(sentiment == null ? '-' : sentiment.toFixed(2));
    return score;
}

function get_sentiment_name(sentiment) {
    if (sentiment > 0) return 'Bullish';
    if (sentiment < 0) return 'Bearish';
    return 'Neutral';
}

function set_mindshare({ mindshare, mindshare_change, top_percent }) {
    const change = Math.round(mindshare_change);
    const container = document.getElementById('social-mindshare');
    container.replaceChildren(create_element('span', 'social-value', Math.round(mindshare)));
    if (change !== 0) {
        const arrow = change > 0 ? '\u2191' : '\u2193';
        container.append(create_element('span', `social-change ${get_sign_class(change)}`, `${arrow} ${Math.abs(change)}`));
    }
    if (top_percent != null) container.append(create_element('span', 'crypto-tag', `Top ${top_percent}%`));
}

function set_sentiment(sentiment) {
    const container = document.getElementById('social-sentiment');
    if (sentiment == null) {
        container.replaceChildren(create_element('span', 'social-value social-neutral', '-'));
        return;
    }
    container.replaceChildren(
        create_score('social-sentiment-score', sentiment),
        create_element('span', `social-change ${get_sign_class(sentiment)}`, get_sentiment_name(sentiment))
    );
}

//names and images come from an external source: they are always added as text, never as html
function create_influencer(influencer) {
    const item = create_element('a', 'social-influencer');
    item.target = '_blank';
    item.rel = 'noopener';
    item.title = influencer.name;
    if (/^https:\/\//i.test(influencer.link || '')) item.href = influencer.link;

    const avatar = create_element('span', 'social-avatar');
    if (/^https:\/\//i.test(influencer.avatar || '')) avatar.style.backgroundImage = `url(${JSON.stringify(influencer.avatar)})`;
    else avatar.textContent = influencer.name.charAt(0);   //no image: initial of the name

    const content = create_element('span', 'social-influencer-content');
    content.append(
        create_element('span', 'social-name', influencer.name),
        create_score('social-score', influencer.sentiment)
    );
    item.append(avatar, content);
    return item;
}

//social is null or empty if CoinMarketCap doesn't have this data
export function generate_social_card(social) {
    const card = document.getElementById('social-card');
    const is_empty = social?.mindshare == null;
    card.classList.toggle('social-empty', is_empty);
    if (is_empty) {
        card.append(create_element('div', 'card-empty', 'No social data available'));
        return;
    }
    set_mindshare(social);
    set_sentiment(social.sentiment);
    document.getElementById('social-influencers').replaceChildren(...social.influencers.map(create_influencer));
}
