const NOT_AVAILABLE = '-';

//e.g. "July 13, 2010"
function format_launch_date(timestamp) {
    const date = new Date(timestamp);
    if (!timestamp || isNaN(date)) return NOT_AVAILABLE;
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function set_website(website) {
    const link = document.getElementById('val-website');
    if (/^https?:\/\//i.test(website || '')) {
        link.href = website;
        link.innerText = new URL(website).hostname.replace(/^www\./, '');
    } else {
        link.removeAttribute('href');
        link.innerText = NOT_AVAILABLE;
    }
}

function create_tag(text) {
    const tag = document.createElement('span');
    tag.className = 'crypto-tag';
    tag.textContent = text;
    return tag;
}

//shows only the tags that fit in the card
function set_tags(tags) {
    const container = document.getElementById('val-tags');
    container.replaceChildren(...tags.map(create_tag));
    while (container.scrollHeight > container.clientHeight && container.lastElementChild) {
        container.lastElementChild.remove();
    }
}

//the card must be visible: the space available for the tags is measured on the page
export async function generate_token_info_card(supply, website, date_launched, tags) {
    document.getElementById('val-circulating').innerText = supply.circulating_supply || NOT_AVAILABLE;
    document.getElementById('val-total').innerText = supply.total_supply || NOT_AVAILABLE;
    document.getElementById('val-max').innerText = supply.max_supply || NOT_AVAILABLE;
    document.getElementById('val-max').classList.toggle('supply-infinite', supply.max_supply === '∞');
    document.getElementById('val-launch').innerText = format_launch_date(date_launched);
    set_website(website);

    await document.fonts.ready;
    set_tags(tags || []);
}
