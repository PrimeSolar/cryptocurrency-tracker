/**
 * Cryptocurrency Tracker Script
 *
 * This script provides an extensive tracker for cryptocurrency prices
 * and news. It utilizes the CoinGecko API to fetch current market data and CoinTelegraph
 * to retrieve the latest news articles in the cryptocurrency space.
 *
 * Key Features:
 * - Displays a list of cryptocurrencies along with their current prices, market capitalization,
 *   and price changes.
 * - Allows users to mark cryptocurrencies as favorites and stores their preferences
 *   in local storage for persistence across sessions.
 * - Includes a search functionality to filter cryptocurrencies based on user input.
 * - Supports price alert functionality, notifying users when a selected cryptocurrency
 *   reaches a specified price.
 * - Has a dark mode theme toggle that persists user preferences using local storage.
 * - Fetches and displays the latest cryptocurrency news articles with links.
 * - Automatically refreshes cryptocurrency prices and news articles at specified intervals.
 * - Language selector with dynamic localization that updates the user interface,
 *   including the application name, navigation, and UI components.
 *   Cryptocurrency Tracker supports English, Spanish, French, Portuguese, Serbian, and Arabic,
 *   making it inclusive and accessible. User language preference is persisted
 *   in local storage for a consistent experience across sessions. The application implements
 *   professional internationalization best practices enabling global accessibility.
 *
 * Copyright © Vladislav Kazantsev
 * All rights reserved.
 * This code is the intellectual property of Vladislav Kazantsev.
 * You are welcome to clone the related repository and use the code for exploratory purposes.
 * However, unauthorized reproduction, modification, or redistribution of this code (including cloning of related repository or altering it for activities beyond exploratory use) is strictly prohibited.
 * Code snippets may be shared only when the original author is explicitly credited and a direct link to the original source of the code is provided alongside the code snippet.
 * Sharing the link to the file is permitted, except when directed toward retrieval purposes.
 * Any form of interaction with this file is strictly prohibited when facilitated by the code, except when such interaction is for discussion or exchange purposes with others.
 * This copyright notice applies globally.
 * For inquiries about collaboration, usage outside exploratory purposes, or permissions, please contact: hypervisor7@pm.me
 */

let cryptoDataContainer = document.getElementById("crypto-data");
const searchInput = document.getElementById("search");
const modal = document.getElementById("price-alert-modal");
const closeButton = document.querySelector(".close-button");
const setCryptocurrencyPriceAlertButton =
  document.getElementById("set-alert-button");
const themeButton = document.getElementById("theme-button");
const loadingSpinner = document.getElementById("loading-spinner");
let currentCoinId = null;
const errorMessage = document.createElement("div");
errorMessage.className = "error-message";
cryptoDataContainer.appendChild(errorMessage);

/**
 * The script includes detailed commentaries
 * to support stakeholders with varying levels of JS (JavaScript) knowledge,
 * to show intentional logic decisions,
 * and to improve maintainability.
 */
let darkMode = JSON.parse(localStorage.getItem("darkMode")) || false;
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let latestCryptoData = [];

/** Debounce function to limit the rate of function calls. */
function debounce(func, delay) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), delay);
  };
}

/** Function to fetch cryptocurrency prices. */
async function fetchCryptoPrices() {
  loadingSpinner.style.display = "block";
  errorMessage.textContent = "";
  cryptoDataContainer.innerHTML = "";

  try {
    const response = await fetch(
      "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false"
    );
    if (!response.ok) throw new Error("Failed to fetch data from the server.");

    const data = await response.json();
    latestCryptoData = data;
    populateCryptoData(data);
  } catch (error) {
    console.error("Error fetching data:", error);
    errorMessage.textContent = "Error loading data. Please try again later.";
  } finally {
    loadingSpinner.style.display = "none";
  }
}

/** Function to populate cryptocurrency data. */
function populateCryptoData(data) {
  /** Clear previous data to avoid duplication. */
  cryptoDataContainer.innerHTML = "";

  /** Get the current language from localStorage. */
  const currentLanguage = localStorage.getItem("selectedLanguage") || "en";

  /** Determine the translation object based on current language. */
  const langTranslations = translations[currentLanguage] || translations["en"];

  /** Move favorites to top. */
  const favoriteCoins = data.filter((coin) => favorites.includes(coin.id));
  const nonFavoriteCoins = data.filter((coin) => !favorites.includes(coin.id));
  const sortedData = [...favoriteCoins, ...nonFavoriteCoins];

  /** Build all cards first. */
  const fragment = document.createDocumentFragment();

  /** Create cards for each cryptocurrency. */
  sortedData.forEach((coin) => {
    const card = document.createElement("div");
    card.className = "crypto-card";
    card.dataset.id = coin.id;

    /** Determine arrow direction. */
    const arrowBadge =
      coin.price_change_percentage_24h >= 0
        ? '<svg width="14" height="14" fill="lightgreen"><polygon points="7,0 14,14 0,14" /></svg>'
        : '<svg width="14" height="14" fill="red"><polygon points="7,14 14,0 0,0" /></svg>';

    /** Create cards for each currency. */
    card.innerHTML = `
    <div class="market-cap-rank"
      title="${coin.name} ${langTranslations.labels.marketCapRank}">${Number(
      coin.market_cap_rank || 0
    ).toLocaleString()}</div>
      <h2 class="coin-title" data-coin-name="${coin.name}">${
      coin.name
    }<br />(${coin.symbol.toUpperCase()})</h2>
    <img src="${coin.image}" alt="${coin.name} Logo" loading="lazy"/>
    <p class="current-price" data-price="${coin.current_price}">
      ${langTranslations.labels.price}: ${Number(coin.current_price).toFixed(2)}
      USD ${arrowBadge}
    </p>
    <p class="price-change">
      ${langTranslations.labels.change}: ${Number(
      coin.price_change_percentage_24h || 0
    ).toFixed(2)}%
    </p>
    <p class="market-cap">
      ${langTranslations.labels.marketCap}: ${Number(
      coin.market_cap || 0
    ).toLocaleString()} USD
    </p>
    <button
      type="button"
      class="favorite-button"
      aria-label="toggle-favorite"
    ></button>
    <button class="alert-button" data-tooltip="${langTranslations.buttons.alertTooltip.replace(
      "{coinName}",
      coin.name
    )}">
      ${langTranslations.buttons.setPriceAlert}
    </button>
    `;

    fragment.appendChild(card);
  });

  cryptoDataContainer.appendChild(fragment);

  /** Attach event listeners after cards are in DOM. */
  const cards = cryptoDataContainer.getElementsByClassName("crypto-card");
  for (let card of cards) {
    const coinId = card.dataset.id;
    const coinName =
      card.querySelector(".coin-title").dataset.coinName || coinId;
    const favBtn = card.querySelector(".favorite-button");
    const alertBtn = card.querySelector(".alert-button");

    /** Initial favorite button tooltip. */
    const isFav = favorites.includes(coinId);
    favBtn.textContent = isFav
      ? langTranslations.buttons.removeFromFavorites
      : langTranslations.buttons.addToFavorites;
    favBtn.setAttribute(
      "data-tooltip",
      isFav
        ? langTranslations.buttons.favoriteTooltipRemove.replace(
            "{coinName}",
            coinName
          )
        : langTranslations.buttons.favoriteTooltipAdd.replace(
            "{coinName}",
            coinName
          )
    );

    favBtn.addEventListener("click", () => toggleFavorite(coinId));
    alertBtn.addEventListener("click", () => setPriceAlert(coinId));
  }

  /** Ensure favorites visual state is correct. */
  updateFavoritesDisplay();
}

function toggleFavorite(coinId) {
  if (favorites.includes(coinId)) {
    favorites.splice(favorites.indexOf(coinId), 1);
  } else {
    favorites.push(coinId);
  }
  localStorage.setItem("favorites", JSON.stringify(favorites));

  /** Re-render from cached data instead of re-fetching. */
  updateCryptoDisplay(
    document.getElementById("filter-select").value,
    document.getElementById("sort-select").value
  );

  /** Ensure visual favorite markers updated across all cards. */
  updateFavoritesDisplay();
}

/** Function to update favorites display. */
function updateFavoritesDisplay() {
  const cards = cryptoDataContainer.getElementsByClassName("crypto-card");
  for (let card of cards) {
    const coinId = card.dataset.id;
    if (favorites.includes(coinId)) {
      card.classList.add("favorite");
      card.querySelector(".favorite-button").classList.add("favorite");
    } else {
      card.classList.remove("favorite");
      card.querySelector(".favorite-button").classList.remove("favorite");
    }
  }
}

/** Debounced search functionality. */
const debouncedSearch = debounce(() => {
  const filter = searchInput.value.toLowerCase();
  const cards = cryptoDataContainer.getElementsByClassName("crypto-card");

  for (let card of cards) {
    const coinName = card.querySelector("h2").textContent.toLowerCase();
    card.style.display = coinName.includes(filter) ? "" : "none";
  }
}, 300); /** 300ms debounce delay */

/** Apply the theme on page load. */
document.body.classList.toggle("dark-mode", darkMode);
themeButton.innerHTML = `<i class="fas fa-adjust"></i> ${
  darkMode ? "Dark Theme" : "Light Theme"
}`;

/** Event listeners. */
searchInput.addEventListener("input", debouncedSearch);
themeButton.addEventListener("click", () => {
  darkMode = !darkMode;
  document.body.classList.toggle("dark-mode", darkMode);
  localStorage.setItem("darkMode", JSON.stringify(darkMode));

  /** Get the current selected language. */
  const currentLanguage = document.getElementById("language-select").value;

  /** Update theme button text based on language and current mode. */
  themeButton.innerHTML = `<i class="fas fa-adjust"></i> ${
    darkMode
      ? translations[currentLanguage].controls.darkTheme
      : translations[currentLanguage].controls.lightTheme
  }`;
});

document.addEventListener("DOMContentLoaded", () => {
  const filterSelect = document.getElementById("filter-select");
  const sortSelect = document.getElementById("sort-select");

  filterSelect.addEventListener("change", () => {
    const selectedFilter = filterSelect.value;
    console.log("Selected Filter:", selectedFilter);
    updateCryptoDisplay(selectedFilter, sortSelect.value);
  });

  sortSelect.addEventListener("change", () => {
    updateCryptoDisplay(filterSelect.value, sortSelect.value);
  });
});

function updateCryptoDisplay(filter, sort) {
  if (!Array.isArray(latestCryptoData) || latestCryptoData.length === 0) return;

  let data = [...latestCryptoData];

  /** Apply filter. */
  if (filter === "favorites") {
    data = data.filter((coin) => favorites.includes(coin.id));
  }

  /** Apply sort. */
  if (sort === "marketCap") {
    data.sort((a, b) => (b.market_cap || 0) - (a.market_cap || 0));
  } else if (sort === "price") {
    data.sort((a, b) => (b.current_price || 0) - (a.current_price || 0));
  } else if (sort === "priceChange") {
    data.sort(
      (a, b) =>
        (b.price_change_percentage_24h || 0) -
        (a.price_change_percentage_24h || 0)
    );
  }

  cryptoDataContainer.innerHTML = "";
  populateCryptoData(data);
}

/** Function to open the price alert modal window. */
function setPriceAlert(coinId) {
  currentCoinId = coinId; /** Store the current coin identifier. */
  modal.style.display = "block"; /** Show the modal. */
}

/** Event listener for the close button. */
closeButton.addEventListener("click", () => {
  modal.style.display = "none"; /** Hide the modal. */
});

/** Function to set a price alert. */
const setPriceAlertAction = () => {
  const alertPrice = parseFloat(document.getElementById("alert-price").value);

  /** Retrieve current language from localStorage. */
  const currentLanguage = localStorage.getItem("selectedLanguage") || "en";

  /** Select appropriate translations. */
  const langTranslations = translations[currentLanguage] || translations["en"];

  if (isNaN(alertPrice)) {
    alert(langTranslations.errorMessages.invalidPrice);
  } else {
    const priceAlerts = JSON.parse(localStorage.getItem("priceAlerts")) || {};
    priceAlerts[currentCoinId] = alertPrice;
    localStorage.setItem("priceAlerts", JSON.stringify(priceAlerts));
    const coinName = document
      .querySelector(`.crypto-card[data-id="${currentCoinId}"] h2`)
      .textContent.split(" ")[0];
    alert(
      langTranslations.alerts.priceAlertSet
        .replace("{price}", alertPrice)
        .replace("{coinName}", coinName)
    );

    modal.style.display = "none";
  }
};

/** Event listener for the set alert button when clicking it. */
setCryptocurrencyPriceAlertButton.addEventListener("click", () =>
  setPriceAlertAction()
);

/** Event listener for the cryptocurrency input field when pressing the "Enter" button. */
document.getElementById("alert-price").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    setPriceAlertAction();
  }
});

/** Function to capitalize the first letter of a string. */
function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

function checkPriceAlerts() {
  const alerts = JSON.parse(localStorage.getItem("priceAlerts")) || {};
  const cards = cryptoDataContainer.getElementsByClassName("crypto-card");

  for (let card of cards) {
    const coinId = card.dataset.id;
    const currentPrice = parseFloat(
      card.querySelector("p").textContent.match(/[\d.]+/)[0]
    );

    if (alerts[coinId]) {
      const alertPrice = alerts[coinId];

      if (currentPrice >= alertPrice) {
        alert(
          `Price alert! ${capitalizeFirstLetter(
            coinId
          )} has reached ${currentPrice} USD.`
        );
        delete alerts[coinId];
      }
    }
  }
  localStorage.setItem("priceAlerts", JSON.stringify(alerts));
}

const newsSectionContainer = document.createElement("section");
newsSectionContainer.id = "news-section";

const newsHeading = document.createElement("h2");
newsHeading.textContent = "Latest Cryptocurrency News";

const articlesContainer = document.createElement("div");
articlesContainer.id = "news-articles";

newsSectionContainer.appendChild(newsHeading);
newsSectionContainer.appendChild(articlesContainer);

document.body.appendChild(newsSectionContainer);

async function fetchCryptoNews() {
  try {
    const rssUrl = "https://cointelegraph.com/rss";
    const callbackName = `newsRSS2JSONCallback${Date.now()}${Math.random()
      .toString(36)
      .slice(2)}`;

    const data = await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeoutId = setTimeout(
        () => finish(new Error("RSS timed out")),
        15000
      );

      function finish(error, result) {
        clearTimeout(timeoutId);
        delete window[callbackName];
        script.remove();

        if (error) reject(error);
        else resolve(result);
      }

      window[callbackName] = (result) => {
        if (result.status !== "ok") {
          finish(new Error(result.message || "Error receiving RSS"));
        } else {
          finish(null, result);
        }
      };

      script.onerror = () => finish(new Error("Failed to load RSS"));
      script.src =
        `https://api.rss2json.com/v1/api.json` +
        `?rss_url=${encodeURIComponent(rssUrl)}` +
        `&callback=${callbackName}`;

      document.head.appendChild(script);
    });

    if (data.status !== "ok") {
      throw new Error("Failed to parse RSS feed");
    }

    const articles = data.items.map((item) => {
      const image = extractImageUrl(item);
      const cleanDescription = extractPlainText(item.description).trim();

      return {
        url: item.link,
        image: image,
        title: item.title,
        categories: item.categories || [],
        description: cleanDescription,
        author: item.author || "Cointelegraph",
        publishedAt: item.pubDate,
      };
    });

    displayNewsArticles(articles);
  } catch (error) {
    console.error("Error fetching news:", error.message);
    newsSectionContainer.innerHTML =
      "<p>Error loading news. Please try again later.</p>";
  }
}

function extractImageUrl(item) {
  if (item.enclosure && item.enclosure.link) {
    return item.enclosure.link;
  }
  return null;
}

function extractPlainText(html) {
  if (!html) return "";
  const parser = new DOMParser();
  const parsedHTML = parser.parseFromString(html, "text/html");
  return parsedHTML.body.textContent || "";
}

// function getReadingTime(text) {
//   const wordsPerMinute = 217;
//   const words = text.trim().split(/\s+/).length;
//   return words < wordsPerMinute
//     ? "< 1 min"
//     : `${Math.floor(words / wordsPerMinute)} min`;
// }

function displayNewsArticles(articles) {
  const articlesContainer = document.getElementById("news-articles");
  articlesContainer.innerHTML = "";

  articles.forEach((article) => {
    const articleElement = document.createElement("div");
    articleElement.className = "news-article";

    const imageHtml = article.image
      ? `<img
           src="${article.image}"
           alt="${article.title}"
           loading="lazy"
           onerror="this.style.display='none'
         "/>`
      : "";

    const categoriesHtml =
      article.categories.length > 0
        ? `<div class="news-categories">${article.categories
            .map((cat) => `<span class="category-tag">${cat}</span>`)
            .join("")}</div>`
        : "";

    // const readingTime = getReadingTime(article.description);
    const publishDate = new Date(article.publishedAt);
    const formattedDate = publishDate.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    // const truncatedDescription =
    //   article.description.length > 50
    //     ? article.description.slice(0, 50) + "..."
    //     : article.description;

    articleElement.innerHTML = `
      <a href="${article.url}" target="_blank" class="news-link">
        ${imageHtml}
        <div class="news-content">
          <h3 class="news-title">${article.title}</h3>
          ${categoriesHtml}
          <p class="news-description"">${article.description}</p>
          <div class="news-details">
            <p class="news-author">Author: ${article.author}</p>
            <p class="news-date">Published: ${formattedDate}</p>
          </div>
        </div>
      </a>
    `;

    articlesContainer.appendChild(articleElement);
  });
}

/** Add language persistence logic. */
let currentLanguage = localStorage.getItem("selectedLanguage") || "en";

/** Modify the language selector event listener. */
document
  .getElementById("language-select")
  .addEventListener("change", (event) => {
    const selectedLanguage = event.target.value;

    /** Update the language selector dropdown to show the correct selected language. */
    document.getElementById("language-select").value = selectedLanguage;

    /** Save the selected language to localStorage. */
    localStorage.setItem("selectedLanguage", selectedLanguage);

    /** Update text for the selected language. */
    updateText(selectedLanguage);
  });

/** Initialize the application. */
document.addEventListener("DOMContentLoaded", () => {
  /** Set the language selector to the saved language. */
  document.getElementById("language-select").value = currentLanguage;

  /** Update text with the saved language. */
  updateText(currentLanguage);

  fetchCryptoPrices()
    .then(() => {
      fetchCryptoNews();
    })
    .catch((error) => {
      console.error("Error fetching cryptocurrency prices:", error);
    });

  setInterval(() => {
    fetchCryptoPrices()
      .then(() => {
        fetchCryptoNews();
      })
      .catch((error) => {
        console.error("Error fetching cryptocurrency prices:", error);
      });
  }, 60000);

  setInterval(checkPriceAlerts, 60000);
});
