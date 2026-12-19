<div align="center">

# Portfolio Tracker

**Stocks, ETFs, crypto and commodities in one dark, fast desktop app.**<br>
Your portfolios stay in a file on your computer: no sign-up, no bank login.

![Python](https://img.shields.io/badge/Python-3.14-3776AB?style=flat-square&logo=python&logoColor=white)
![pywebview](https://img.shields.io/badge/pywebview-6.2-10b981?style=flat-square)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat-square&logo=chartdotjs&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square)

<img src="docs/images/portfolio.png" alt="Portfolio page: value and invested money over time, with the assets owned" width="900">

</div>

## What it does

- **Portfolios:** create as many as you want, each with its own name, description and icon. See them one by one or all together.
- **Value vs invested:** the green line is what you have, the blue one is what you put in. The gap is your gain.
- **8,304 assets to search:** 7,006 stocks, 867 ETFs, 399 cryptocurrencies and 32 commodities.
- **Real detail pages:** every asset class has its own panels, not the same three numbers for everything.
- **Favorites:** prices, changes from 1 day to 1 year and the last month at a glance.
- **11 currencies:** portfolios and favorites are converted to the one you choose.
- **Multiple accounts:** each with its own picture, portfolios, favorites and preferences.

## A page for every asset

<table>
  <tr>
    <td width="50%"><img src="docs/images/stock.png" alt="Stock page"><br><b>Stocks</b>: analyst recommendations, revenue and net income, earnings per share, dividends</td>
    <td width="50%"><img src="docs/images/etf.png" alt="ETF page"><br><b>ETFs</b>: costs and fund details, country and sector allocation, top holdings</td>
  </tr>
  <tr>
    <td><img src="docs/images/crypto.png" alt="Crypto page"><br><b>Crypto</b>: supply, staking and yield providers, social insights, dominance</td>
    <td><img src="docs/images/commodity.png" alt="Commodity page"><br><b>Commodities</b>: contract details, seasonality, futures curve, gold/silver ratio</td>
  </tr>
</table>

Every page also has the price chart, from 1 day to the whole history, and the latest news.

<table>
  <tr>
    <td width="50%"><img src="docs/images/rainbow.png" alt="Bitcoin rainbow chart"></td>
    <td width="50%"><img src="docs/images/futures_curve.png" alt="Gold futures curve"></td>
  </tr>
</table>

### Favorites

<img src="docs/images/favorites.png" alt="Favorites page">

*The portfolios in the screenshots are made up.*

## Getting started

You need [Python](https://www.python.org/downloads/) (developed and tested with 3.14 on Windows) and an internet connection.

```powershell
git clone https://github.com/AlexFiliberto97/portfolio-tracker.git
cd portfolio-tracker
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env
.venv\Scripts\python main.py
```

### CoinMarketCap key

The crypto pages need a [CoinMarketCap API key](https://coinmarketcap.com/api/). Put it in the `.env` file:

```ini
CMC_API_KEY=your_api_key_here
```

Without the key, the crypto detail pages don't open. Everything else works.

## Your data

Accounts, portfolios and pictures are saved in `data/accounts/`, and the key in `.env`. Git ignores both, so they don't end up in a commit by mistake.

The app has no server of its own. It goes online to download prices, news and images, so the services below can see which assets you look up, but not how many you own or what you paid. Fonts and Chart.js come from Google Fonts and jsDelivr.

## How gains are calculated

- The value of each day uses that day's prices and exchange rates.
- Money you add is not counted as a gain.
- Commissions, dividends and sales are not supported yet.

## Where the data comes from

| Source | Used for |
|---|---|
| [Yahoo Finance](https://finance.yahoo.com) | Prices, financials, news and futures |
| [justETF](https://www.justetf.com) | ETF details, allocations and holdings |
| [Binance](https://www.binance.com) | Crypto prices |
| [CoinMarketCap](https://coinmarketcap.com) | Crypto details, yields, social data and news |
| [ExchangeRate-API](https://www.exchangerate-api.com) | Exchange rates |

## Project structure

```text
main.py                 opens the window
modules/
  PortfolioAPI.py       methods called by the pages
  Portfolios.py         value, invested money and gains
  Accounts.py           accounts saved on the computer
  SettingsWindow.py     small separate windows
  YahooFinance.py, JustEtf.py, CryptoPrices.py, Commodities.py
                        data of each asset class
frontend/               HTML, CSS, JavaScript and logos
data/                   list of the assets
```

The interface is plain HTML, CSS and JavaScript, with no build step. [pywebview](https://pywebview.flowrl.com) shows it in a desktop window and connects it to Python.

## Disclaimer

This is a personal project, not financial advice. It isn't affiliated with any of the services above: data can be late, wrong or missing, and it may stop working if they change something.
