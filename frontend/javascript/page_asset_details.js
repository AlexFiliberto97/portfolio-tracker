
import { generate_analyst_recommendation_chart } from './chart_analyst_recommendations.js';
import { generate_earnings_per_share_chart } from './chart_earnings_per_share.js';
import { generate_price_chart } from './chart_historical_price.js';
import { generate_dividends_chart } from "./chart_dividends.js";
import { generate_rainbow_chart } from "./chart_rainbow.js";
import { generate_history_chart } from "./chart_history.js";
import { generate_social_card } from "./chart_social_insights.js";
import { format_price } from "./format_price.js";
import { generate_revenue_chart } from './chart_revenue.js';
import { generate_token_info_card } from "./chart_token_info.js";
import { generate_yield_card } from './chart_yield.js';
import { generate_news_chart } from "./chart_news.js";
import { generate_etf_pie_chart } from "./chart_pie.js"
import { generate_etf_info_card } from "./chart_etf_info.js";
import { generate_top_holdings_card } from "./chart_top_holdings.js";
import { generate_commodity_info_card } from "./chart_commodity_info.js";
import { generate_seasonality_chart } from "./chart_seasonality.js";
import { generate_futures_curve_chart } from "./chart_futures_curve.js";

/*
import { renderEtfAllocation } from './etf_pie_chart.js';
import { renderStockNews } from './chart_news.js';
*/

/*const sampleHoldings = [
    {
        name: "NVIDIA Corp",
        percentage: 0.05, // Può essere decimale (es. 0.084 -> 8.4%) o un numero diretto
        thumbnail: "https://images.example.com/logos/nvda.png" // URL dell'immagine/logo
    },
    {
        name: "Microsoft Corp",
        percentage: 0.071,
        thumbnail: "https://images.example.com/logos/msft.png"
    },
    {
        name: "Apple Inc",
        percentage: 0.052,
        thumbnail: "https://images.example.com/logos/aapl.png"
    },
    {
        name: "Amazon.com Inc",
        percentage: 0.038,
        thumbnail: "https://images.example.com/logos/amzn.png"
    }
];

const BUBBLE_COLORS = [
    { bg: 'rgba(16, 185, 129, 0.25)', border: '#10b981' },
    { bg: 'rgba(59, 130, 246, 0.25)', border: '#3b82f6' },
    { bg: 'rgba(139, 92, 246, 0.25)', border: '#8b5cf6' },
    { bg: 'rgba(249, 115, 22, 0.25)', border: '#f97316' },
    { bg: 'rgba(236, 72, 153, 0.25)', border: '#ec4899' },
    { bg: 'rgba(250, 204, 21, 0.25)', border: '#facc15' }
];

const SAFE_POSITIONS = [
    { left: 28, top: 50 },
    { left: 72, top: 48 },
    { left: 50, top: 28 },
    { left: 50, top: 72 },
    { left: 16, top: 28 },
    { left: 82, top: 72 }
];*/

/*export function renderTopHoldings(holdingsData) {
    const container = document.getElementById('holdings-cluster-container');
    if (!container) return;

    const tooltip = document.getElementById('clusterTooltip');
    container.innerHTML = '';
    if (tooltip) container.appendChild(tooltip);

    if (!holdingsData || holdingsData.length === 0) return;

    const processed = holdingsData.map(item => {
        let rawVal = typeof item.percentage === 'number' ? item.percentage : parseFloat(item.percentage) || 0;
        const percent = (rawVal > 0 && rawVal <= 1) ? rawVal * 100 : rawVal;
        return { name: item.name || 'Asset', percent };
    });

    const percents = processed.map(h => h.percent);
    const maxP = Math.max(...percents);
    const minP = Math.min(...percents);
    const range = maxP - minP;

    const minSize = 70;
    const maxSize = 130;

    processed.forEach((item, index) => {
        let size;
        if (range === 0) {
            size = (minSize + maxSize) / 2;
        } else {
            const scale = (item.percent - minP) / range;
            size = minSize + (scale * (maxSize - minSize));
        }

        const pos = SAFE_POSITIONS[index % SAFE_POSITIONS.length];
        const color = BUBBLE_COLORS[index % BUBBLE_COLORS.length];

        const bubble = document.createElement('div');
        bubble.className = 'cluster-bubble';
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;
        bubble.style.left = `${pos.left}%`;
        bubble.style.top = `${pos.top}%`;
        bubble.style.transform = 'translate(-50%, -50%)';
        bubble.style.backgroundColor = color.bg;
        bubble.style.borderColor = color.border;

        const firstName = item.name.split(' ')[0];
        if (size >= 85 && firstName.length * 8 < size - 20) {
            bubble.style.fontSize = `${Math.min(size / 5, 12)}px`;
            bubble.innerText = firstName;
        }

        // 🟢 TOOLTIP IDENTICO A CHART.JS (Titolo sopra, Valore sotto)
        bubble.addEventListener('mouseenter', () => {
            if (!tooltip) return;
            const titleEl = tooltip.querySelector('.cluster-tooltip-title');
            const bodyEl = tooltip.querySelector('.cluster-tooltip-body');

            if (titleEl) titleEl.innerText = item.name;
            if (bodyEl) bodyEl.innerText = `Peso: ${item.percent.toFixed(1)}%`;

            tooltip.style.display = 'block';
        });

        bubble.addEventListener('mousemove', (e) => {
            if (!tooltip) return;
            const rect = container.getBoundingClientRect();
            const x = e.clientX - rect.left + 15;
            const y = e.clientY - rect.top - 45;
            tooltip.style.left = `${x}px`;
            tooltip.style.top = `${y}px`;
        });

        bubble.addEventListener('mouseleave', () => {
            if (!tooltip) return;
            tooltip.style.display = 'none';
        });

        container.appendChild(bubble);
    });
}*/




//favorite star toggle: visual only for now
const favorite_btn = document.getElementById("favorite-btn");

function show_favorite_state(is_favorite){
    favorite_btn.classList.toggle("active", is_favorite);
    favorite_btn.setAttribute("aria-pressed", String(is_favorite));
    favorite_btn.title = is_favorite ? "Remove from favorites" : "Add to favorites";
}

//loads the state of the favorite star and saves it when it's clicked
async function setup_favorite_button(asset_id){
    show_favorite_state(await window.pywebview.api.is_favorite(asset_id));
    favorite_btn.addEventListener("click", async () => {
        const is_favorite = !favorite_btn.classList.contains("active");
        show_favorite_state(is_favorite);
        await window.pywebview.api.set_favorite(asset_id, is_favorite);
    });
}

//
function hide_all_panels(){
    document.getElementById("revenue-chart").classList.add("invisible");
    document.getElementById("recommendations-chart").classList.add("invisible");
    document.getElementById("esp-chart").classList.add("invisible");
    document.getElementById("news-card").classList.add("invisible");
    document.getElementById("dividends-chart").classList.add("invisible");
    document.getElementById("rainbow-chart").classList.add("invisible");
    document.getElementById("eth-btc-chart").classList.add("invisible");
    document.getElementById("social-card").classList.add("invisible");
    document.getElementById("dominance-chart").classList.add("invisible");
    document.getElementById("supply-card").classList.add("invisible");
    document.getElementById("etf-info-card").classList.add("invisible");
    document.getElementById("holdings-card").classList.add("invisible");
    document.getElementById("yield-panel").classList.add("invisible");
    document.getElementById("pie-chart_container").classList.add("invisible");
    document.getElementById("commodity-info-card").classList.add("invisible");
    document.getElementById("seasonality-chart").classList.add("invisible");
    document.getElementById("futures-curve-chart").classList.add("invisible");
    document.getElementById("gold-silver-chart").classList.add("invisible");
}


//quarterly or annual financials (null if not available)
function get_financials(asset_info, period){
    return period === "annually" ? asset_info.annual_financials : asset_info.quarterly_financials;
}

async function draw_revenue_chart(financials){
    await generate_revenue_chart(
        financials.labels,
        financials.revenues,
        financials.net_income,
        financials.unit
    );
}

//colors of the bitcoin and ethereum charts
const BITCOIN_RGB = "247, 147, 26";
const ETHEREUM_RGB = "98, 126, 234";
const ETH_BTC_RGB = "16, 185, 129";

//colors of the gold/silver ratio chart (the one of the metal shown in the page)
const GOLD_RGB = "212, 160, 23";
const SILVER_RGB = "192, 192, 200";

//number of news in the normal card and in the long one (as tall as two cards)
const SHORT_NEWS_COUNT = 4;
const LONG_NEWS_COUNT = 8;

//shows the news card: the long version is used if there are enough news and another chart below on its left
function show_news_card(news, has_chart_below){
    const is_long = has_chart_below && news.length >= LONG_NEWS_COUNT;
    const news_card = document.getElementById("news-card");
    news_card.classList.remove("invisible");
    news_card.classList.toggle("news-card-long", is_long);
    generate_news_chart(news.slice(0, is_long ? LONG_NEWS_COUNT : SHORT_NEWS_COUNT));
}

//shows a chart card without data: only the title and a message, in place of the chart
function show_empty_card(card_id, title, message){
    const card = document.getElementById(card_id);
    card.classList.remove("invisible");
    card.classList.add("chart-card-empty");
    [["card-title", title], ["card-empty", message]].forEach(([class_name, text]) => {
        const element = document.createElement("div");
        element.className = class_name;
        element.textContent = text;
        card.append(element);
    });
}

//financials of the asset shown in the page, used by the quarterly/annually buttons
let loaded_financials = {};

//the asset comes with the YTD prices: they are replaced if another period is chosen in the preferences
async function load_preferred_period(asset_id, asset_info){
    const period = await window.pywebview.api.get_chart_period();
    if (period === "YTD") return;
    try {
        asset_info.price = (await window.pywebview.api.get_asset_information(asset_id, true, period)).price;
    } catch (error) {
        console.warn(`${period} prices not available`, error);
        return;
    }
    tfButtons.forEach(button => button.classList.toggle("active", button.textContent.trim() === period));
}

//wait for page listener to be ready
window.addEventListener('pywebviewready', async () => {
    if (await open_start_page()) return;

    //retrieving asset id from url param and asset info
    const asset_id = new URLSearchParams(window.location.search).get('asset_id');
    setup_favorite_button(asset_id);
    const asset_info = await window.pywebview.api.get_asset_information(asset_id);
    await load_preferred_period(asset_id, asset_info);
    loaded_financials = {
        quarterly_financials: asset_info.quarterly_financials,
        annual_financials: asset_info.annual_financials
    };
    hide_all_panels();

    //setting thumbnail
    const thumbContainer = document.getElementById("asset-thumbnail");
    const img = document.createElement("img");
    img.src = asset_info.asset_thumbnail;
    thumbContainer.appendChild(img);

    document.getElementById("asset-id").value = asset_id;
    document.getElementById("asset-long-name").innerText = asset_info.asset_name;
    document.getElementById("ticker-badge").innerText = asset_info.asset_ticker;
    document.getElementById("currency-area").innerText = asset_info.currency;
    document.getElementById("tags-area").innerHTML = asset_info.html_tags.join("");

    let price_change_text = ""
    if (asset_info.price.price_change === 0){
        document.getElementById("price-value").classList.add("price-neutral");
        document.getElementById("currency-area").classList.add("price-neutral");
        document.getElementById("price-change-badge").classList.add("neutral");
        price_change_text = "+0%"
    }else if (asset_info.price.price_change > 0){
        document.getElementById("price-value").classList.add("price-positive");
        document.getElementById("currency-area").classList.add("price-positive");
        document.getElementById("price-change-badge").classList.add("positive");
        price_change_text = `+${asset_info.price.price_change}%`;

    }else if(asset_info.price.price_change < 0){
         document.getElementById("price-value").classList.add("price-negative");
         document.getElementById("currency-area").classList.add("price-negative");
         document.getElementById("price-change-badge").classList.add("negative");
         price_change_text = `${asset_info.price.price_change}%`;
    }

    document.getElementById("price-value").innerText = format_price(asset_info.price.last_price);
    document.getElementById("price-change-badge").innerText = price_change_text;

    //generating price chart
    await generate_price_chart(
        asset_info.price.price_labels,
        asset_info.price.historical_prices,
        asset_info.price.historical_volumes,
        asset_info.price.price_tooltips
    );


    if (asset_info.asset_type === "stock"){

        //generating revenue chart (quarterly, or annually if there is no quarterly data)
        const default_period = asset_info.quarterly_financials ? "quarterly" : "annually";
        if (get_financials(asset_info, default_period)){
            document.getElementById("revenue-chart").classList.remove("invisible");
            pillButtons.forEach(btn => {
                btn.classList.toggle("active", btn.dataset.period === default_period);
                btn.classList.toggle("invisible", !get_financials(asset_info, btn.dataset.period));
            });
            await draw_revenue_chart(get_financials(asset_info, default_period));
        }else{
            show_empty_card("revenue-chart", "Revenue vs net income", "No financials available");
        }

        // generate analyst recommendation chart
        if (asset_info.analyst_recommendations){
            document.getElementById("recommendations-chart").classList.remove("invisible");
            await generate_analyst_recommendation_chart(
                asset_info.analyst_recommendations.labels,
                asset_info.analyst_recommendations.strongSell,
                asset_info.analyst_recommendations.sell,
                asset_info.analyst_recommendations.hold,
                asset_info.analyst_recommendations.buy,
                asset_info.analyst_recommendations.strongBuy
            );
        }else{
            show_empty_card("recommendations-chart", "Analyst recommendations", "No recommendations available");
        }

        //generate earnings per share chart
        if (asset_info.earnings_per_share){
            document.getElementById("esp-chart").classList.remove("invisible");
            await generate_earnings_per_share_chart(
                asset_info.earnings_per_share.labels,
                asset_info.earnings_per_share.actual,
                asset_info.earnings_per_share.estimate
            );
        }else{
            show_empty_card("esp-chart", "Earnings per share", "No earnings available");
        }

        //generate news chart (long version with more news if there is the dividends chart on its left)
        show_news_card(asset_info.news || [], asset_info.dividends != null);

        //generate dividends chart (the card is hidden if the company has never paid them)
        if (asset_info.dividends != null){
            document.getElementById("dividends-chart").classList.remove("invisible");
            generate_dividends_chart(asset_info.dividends.labels, asset_info.dividends.values);
        }

    }else if(asset_info.asset_type === "crypto"){

        //token info
        document.getElementById("supply-card").classList.remove("invisible");
        await generate_token_info_card(
            asset_info.supply,
            asset_info.website,
            asset_info.date_launched,
            asset_info.tags
        );

        //token yield
        document.getElementById("yield-panel").classList.remove("invisible");
        generate_yield_card('yield-panel', asset_info.yield);

        //news (long version next to the dominance chart)
        show_news_card(asset_info.news, asset_info.dominance != null);

        //rainbow chart (BTC only)
        if (asset_info.rainbow != null){
            document.getElementById("rainbow-chart").classList.remove("invisible");
            await generate_rainbow_chart(asset_info.rainbow.bands, asset_info.rainbow.actual_price, asset_info.rainbow.dates)
        }

        //ETH/BTC chart (ETH only)
        if (asset_info.eth_btc != null){
            document.getElementById("eth-btc-chart").classList.remove("invisible");
            generate_history_chart({
                canvas_id: "ethBtcChartCanvas",
                title: "ETH/BTC ratio",
                history: asset_info.eth_btc,
                rgb: ETH_BTC_RGB,
                format_label: (value) => value.toFixed(2),
                format_value: (value) => value.toFixed(5)
            });
        }

        //social insights (all the cryptos except BTC and ETH)
        if (asset_id !== "BTCUSDT" && asset_id !== "ETHUSDT"){
            document.getElementById("social-card").classList.remove("invisible");
            generate_social_card(asset_info.social);
        }

        //dominance chart (BTC and ETH only)
        if (asset_info.dominance != null){
            document.getElementById("dominance-chart").classList.remove("invisible");
            const is_bitcoin = asset_id === "BTCUSDT";
            generate_history_chart({
                canvas_id: "dominanceChartCanvas",
                title: `${asset_info.asset_name} dominance`,
                history: asset_info.dominance,
                rgb: is_bitcoin ? BITCOIN_RGB : ETHEREUM_RGB,
                format_label: (value) => `${value}%`,
                format_value: (value) => `${value.toFixed(2)}%`,
                y_options: is_bitcoin ? { max: 100 } : {}
            });
        }

    }else if(asset_info.asset_type === "etf"){

        //general info
        document.getElementById("etf-info-card").classList.remove("invisible");
        generate_etf_info_card(asset_info.etf_details);

        //top holdings
        document.getElementById("holdings-card").classList.remove("invisible");
        generate_top_holdings_card(asset_info.top_holdings);

        //news about the biggest holdings
        show_news_card(asset_info.news, false);

        document.getElementById("pie-chart_container").classList.remove("invisible");
        generate_etf_pie_chart(
            "pie-chart_container",
            asset_info
        );

    }else if(asset_info.asset_type === "commodity"){

        //info about the futures contract
        document.getElementById("commodity-info-card").classList.remove("invisible");
        generate_commodity_info_card(asset_info.contract_details);

        //average return of each month (not available if the history is too short)
        if (asset_info.seasonality){
            document.getElementById("seasonality-chart").classList.remove("invisible");
            generate_seasonality_chart(asset_info.seasonality);
        }else{
            show_empty_card("seasonality-chart", "Seasonality", "Not enough price history");
        }

        //price of the next contracts
        if (asset_info.futures_curve){
            document.getElementById("futures-curve-chart").classList.remove("invisible");
            generate_futures_curve_chart(asset_info.futures_curve);
        }else{
            show_empty_card("futures-curve-chart", "Futures curve", "No contracts available");
        }

        //news (long version next to the gold/silver ratio)
        show_news_card(asset_info.news, asset_info.gold_silver_ratio != null);

        //gold/silver ratio (gold and silver only)
        if (asset_info.gold_silver_ratio != null){
            document.getElementById("gold-silver-chart").classList.remove("invisible");
            generate_history_chart({
                canvas_id: "goldSilverChartCanvas",
                title: "Gold/silver ratio",
                history: asset_info.gold_silver_ratio,
                rgb: asset_id === "SI=F" ? SILVER_RGB : GOLD_RGB,
                format_label: (value) => value.toFixed(0),
                format_value: (value) => value.toFixed(2),
                y_options: { min: 40 }
            });
        }
    }
})



//price chart timeframe change buttons handling
const tfButtons = document.querySelectorAll('.timeframe-selector .tf-btn');
tfButtons.forEach(button => {
    button.addEventListener('click', async (e) => {
        tfButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        const price_timeframe = button.textContent.trim();
        const asset_id = document.getElementById("asset-id").value;
        //const current_currency = document.getElementById("currency-area").innerText;
        let asset_info = await window.pywebview.api.get_asset_information(asset_id, true, price_timeframe);
        await generate_price_chart(
            asset_info.price.price_labels,
            asset_info.price.historical_prices,
            asset_info.price.historical_volumes,
            asset_info.price.price_tooltips
        );

        //remove classes and old color statuses
        const priceValueEl = document.getElementById("price-value");
        const currencyAreaEl = document.getElementById("currency-area");
        const badgeEl = document.getElementById("price-change-badge");
        priceValueEl.classList.remove("price-neutral", "price-positive", "price-negative");
        currencyAreaEl.classList.remove("price-neutral", "price-positive", "price-negative");
        badgeEl.classList.remove("neutral", "positive", "negative");

        let price_change_text = ""
        if (asset_info.price.price_change === 0){
            document.getElementById("price-value").classList.add("price-neutral");
            document.getElementById("currency-area").classList.add("price-neutral");
            document.getElementById("price-change-badge").classList.add("neutral");
            price_change_text = "+0%"
        }else if (asset_info.price.price_change > 0){
            document.getElementById("price-value").classList.add("price-positive");
            document.getElementById("currency-area").classList.add("price-positive");
            document.getElementById("price-change-badge").classList.add("positive");
            price_change_text = `+${asset_info.price.price_change}%`;

        }else if(asset_info.price.price_change < 0){
             document.getElementById("price-value").classList.add("price-negative");
             document.getElementById("currency-area").classList.add("price-negative");
             document.getElementById("price-change-badge").classList.add("negative");
             price_change_text = `${asset_info.price.price_change}%`;
        }

        document.getElementById("price-value").innerText = format_price(asset_info.price.last_price);
        document.getElementById("price-change-badge").innerText = price_change_text;
    });
});








//god pig
const pillButtons = document.querySelectorAll('#earningsPeriodSwitch .pill-btn');
pillButtons.forEach(button => {
    button.addEventListener('click', async (e) => {

        pillButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');

        //generating revenue chart for the selected period
        const financials = get_financials(loaded_financials, button.dataset.period);
        if (financials) await draw_revenue_chart(financials);
    });
});
