"use strict";

/* =========================================
   API
========================================= */

const API =
    "https://en.wikipedia.org/w/api.php";


/* =========================================
   DOM
========================================= */

const searchInput =
    document.getElementById("searchInput");

const searchBtn =
    document.getElementById("searchBtn");

const clearBtn =
    document.getElementById("clearBtn");

const randomBtn =
    document.getElementById("randomBtn");

const themeBtn =
    document.getElementById("themeBtn");

const suggestions =
    document.getElementById("suggestions");

const results =
    document.getElementById("results");

const resultsTitle =
    document.getElementById("resultsTitle");

const resultsDescription =
    document.getElementById(
        "resultsDescription"
    );

const resultCount =
    document.getElementById("resultCount");

const loading =
    document.getElementById("loading");

const error =
    document.getElementById("error");

const loadMore =
    document.getElementById("loadMore");

const history =
    document.getElementById("history");

const favorites =
    document.getElementById("favorites");

const clearHistory =
    document.getElementById(
        "clearHistory"
    );

const resultsPage =
    document.getElementById(
        "resultsPage"
    );

const historyPage =
    document.getElementById(
        "historyPage"
    );

const favoritesPage =
    document.getElementById(
        "favoritesPage"
    );


/* =========================================
   STATE
========================================= */

let currentQuery = "";

let offset = 0;

let suggestionTimer = null;


/* =========================================
   LOCAL STORAGE
========================================= */

let searchHistory =
    getStorage(
        "wikiHistory",
        []
    );

let favoriteArticles =
    getStorage(
        "wikiFavorites",
        []
    );


function getStorage(
    key,
    defaultValue
) {

    try {

        const value =
            localStorage.getItem(key);

        return value
            ? JSON.parse(value)
            : defaultValue;

    } catch {

        return defaultValue;

    }

}


function setStorage(
    key,
    value
) {

    localStorage.setItem(
        key,
        JSON.stringify(value)
    );

}


/* =========================================
   SEARCH
========================================= */

async function searchWikipedia(
    query,
    append = false
) {

    query =
        query.trim();


    if (!query) {

        showError(
            "Please enter something to search."
        );

        return;

    }


    if (!append) {

        currentQuery = query;

        offset = 0;

        results.innerHTML = "";

        showPage("results");

    }


    clearError();

    showLoading();


    try {

        const params =
            new URLSearchParams({

                action: "query",

                generator: "search",

                gsrsearch: currentQuery,

                gsrnamespace: "0",

                gsrlimit: "10",

                gsroffset:
                    String(offset),

                prop:
                    "pageimages|extracts|info",

                exintro: "1",

                explaintext: "1",

                exsentences: "3",

                inprop: "url",

                piprop: "thumbnail",

                pithumbsize: "400",

                format: "json",

                origin: "*"

            });


        const response =
            await fetch(
                `${API}?${params.toString()}`
            );


        if (!response.ok) {

            throw new Error(
                "API request failed"
            );

        }


        const data =
            await response.json();


        const pages =
            data.query?.pages
                ? Object.values(
                    data.query.pages
                )
                : [];


        if (!pages.length) {

            if (!append) {

                showEmpty(
                    "No articles found."
                );

            }

            loadMore.style.display =
                "none";

            return;

        }


        renderResults(
            pages,
            append
        );


        offset += pages.length;


        if (!append) {

            saveHistory(
                currentQuery
            );

        }


        /*
            If Wikipedia gives a continuation
            token, more results exist.
        */

        if (data.continue) {

            loadMore.style.display =
                "block";

        } else {

            loadMore.style.display =
                "none";

        }


    } catch (err) {

        console.error(err);

        showError(
            "Unable to connect to Wikipedia. Check your internet connection."
        );

    } finally {

        hideLoading();

    }

}


/* =========================================
   RENDER RESULTS
========================================= */

function renderResults(
    pages,
    append
) {

    if (!append) {

        results.innerHTML = "";

    }


    resultsTitle.textContent =
        `Results for "${currentQuery}"`;


    resultsDescription.textContent =
        "Wikipedia articles matching your search";


    resultCount.textContent =
        `${offset + pages.length} results`;


    pages.forEach(page => {

        const card =
            createArticleCard(page);

        results.appendChild(card);

    });

}


/* =========================================
   ARTICLE CARD
========================================= */

function createArticleCard(
    page
) {

    const card =
        document.createElement(
            "article"
        );

    card.className =
        "result-card";


    /* IMAGE */

    const image =
        document.createElement(
            "img"
        );

    image.className =
        "result-image";

    image.alt =
        page.title;

    image.loading =
        "lazy";


    if (page.thumbnail?.source) {

        image.src =
            page.thumbnail.source;

    } else {

        image.src =
            "https://upload.wikimedia.org/wikipedia/commons/6/63/Wikipedia-logo.png";

    }


    /* BODY */

    const body =
        document.createElement(
            "div"
        );

    body.className =
        "result-body";


    /* TITLE */

    const title =
        document.createElement(
            "h3"
        );

    title.className =
        "result-title";

    title.textContent =
        page.title;


    /* DESCRIPTION */

    const description =
        document.createElement(
            "p"
        );

    description.className =
        "result-description";

    description.textContent =
        page.extract ||
        "No description available.";


    /* ACTIONS */

    const actions =
        document.createElement(
            "div"
        );

    actions.className =
        "result-actions";


    /* READ */

    const read =
        document.createElement(
            "a"
        );

    read.className =
        "read-button";

    read.textContent =
        "Read Article →";

    read.target =
        "_blank";

    read.rel =
        "noopener noreferrer";

    read.href =
        page.fullurl ||
        `https://en.wikipedia.org/?curid=${page.pageid}`;


    /* FAVORITE */

    const favorite =
        document.createElement(
            "button"
        );

    favorite.className =
        "favorite-button";


    const saved =
        isFavorite(
            page.pageid
        );


    updateFavoriteButton(
        favorite,
        saved
    );


    favorite.addEventListener(
        "click",
        function () {

            toggleFavorite(
                page,
                favorite
            );

        }
    );


    actions.appendChild(read);

    actions.appendChild(favorite);


    body.appendChild(title);

    body.appendChild(description);

    body.appendChild(actions);


    card.appendChild(image);

    card.appendChild(body);


    return card;

}


/* =========================================
   FAVORITES
========================================= */

function isFavorite(
    pageid
) {

    return favoriteArticles.some(
        item =>
            String(item.pageid) ===
            String(pageid)
    );

}


function toggleFavorite(
    page,
    button
) {

    const index =
        favoriteArticles.findIndex(
            item =>
                String(item.pageid) ===
                String(page.pageid)
        );


    if (index === -1) {

        favoriteArticles.push({

            pageid:
                page.pageid,

            title:
                page.title,

            extract:
                page.extract || "",

            thumbnail:
                page.thumbnail?.source || "",

            url:
                page.fullurl ||
                `https://en.wikipedia.org/?curid=${page.pageid}`

        });


    } else {

        favoriteArticles.splice(
            index,
            1
        );

    }


    setStorage(
        "wikiFavorites",
        favoriteArticles
    );


    updateFavoriteButton(
        button,
        isFavorite(page.pageid)
    );


    renderFavorites();

}


function updateFavoriteButton(
    button,
    saved
) {

    button.textContent =
        saved
            ? "⭐ Saved"
            : "☆ Favorite";


    button.classList.toggle(
        "saved",
        saved
    );

}


/* =========================================
   RENDER FAVORITES
========================================= */

function renderFavorites() {

    favorites.innerHTML = "";


    if (
        favoriteArticles.length === 0
    ) {

        favorites.innerHTML = `

            <div class="empty">

                <h3>⭐ No favorites</h3>

                <p>
                    Save articles from your search results.
                </p>

            </div>

        `;

        return;

    }


    favoriteArticles.forEach(
        item => {

            const page = {

                pageid:
                    item.pageid,

                title:
                    item.title,

                extract:
                    item.extract,

                fullurl:
                    item.url,

                thumbnail:
                    item.thumbnail
                        ? {
                            source:
                                item.thumbnail
                        }
                        : null

            };


            favorites.appendChild(
                createArticleCard(page)
            );

        }
    );

}


/* =========================================
   HISTORY
========================================= */

function saveHistory(
    query
) {

    searchHistory =
        searchHistory.filter(
            item =>
                item.toLowerCase() !==
                query.toLowerCase()
        );


    searchHistory.unshift(
        query
    );


    searchHistory =
        searchHistory.slice(
            0,
            10
        );


    setStorage(
        "wikiHistory",
        searchHistory
    );


    renderHistory();

}


function renderHistory() {

    history.innerHTML = "";


    if (
        searchHistory.length === 0
    ) {

        history.innerHTML = `

            <div class="empty">

                <h3>🕘 No search history</h3>

                <p>
                    Your searches will appear here.
                </p>

            </div>

        `;

        return;

    }


    searchHistory.forEach(
        (query, index) => {

            const item =
                document.createElement(
                    "div"
                );

            item.className =
                "history-item";


            const queryButton =
                document.createElement(
                    "button"
                );

            queryButton.className =
                "history-query";

            queryButton.textContent =
                `🔎 ${query}`;

            queryButton.style.background =
                "none";

            queryButton.style.border =
                "none";


            queryButton.addEventListener(
                "click",
                () => {

                    searchInput.value =
                        query;

                    searchWikipedia(
                        query
                    );

                }
            );


            const deleteButton =
                document.createElement(
                    "button"
                );

            deleteButton.className =
                "delete-history";

            deleteButton.textContent =
                "Delete";


            deleteButton.addEventListener(
                "click",
                () => {

                    searchHistory.splice(
                        index,
                        1
                    );

                    setStorage(
                        "wikiHistory",
                        searchHistory
                    );

                    renderHistory();

                }
            );


            item.appendChild(
                queryButton
            );

            item.appendChild(
                deleteButton
            );


            history.appendChild(
                item
            );

        }
    );

}


/* =========================================
   CLEAR HISTORY
========================================= */

clearHistory.addEventListener(
    "click",
    () => {

        searchHistory = [];

        localStorage.removeItem(
            "wikiHistory"
        );

        renderHistory();

    }
);


/* =========================================
   SEARCH BUTTON
========================================= */

searchBtn.addEventListener(
    "click",
    () => {

        searchWikipedia(
            searchInput.value
        );

    }
);


/* =========================================
   ENTER KEY
========================================= */

searchInput.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Enter"
        ) {

            hideSuggestions();

            searchWikipedia(
                searchInput.value
            );

        }

    }
);


/* =========================================
   CLEAR SEARCH
========================================= */

clearBtn.addEventListener(
    "click",
    () => {

        searchInput.value = "";

        clearButtonVisibility();

        results.innerHTML = "";

        resultCount.textContent = "";

        resultsTitle.textContent =
            "Search Wikipedia";

        resultsDescription.textContent =
            "Enter a topic above to begin.";

        loadMore.style.display =
            "none";

        hideSuggestions();

        searchInput.focus();

    }
);


function clearButtonVisibility() {

    clearBtn.style.visibility =
        searchInput.value.trim()
            ? "visible"
            : "hidden";

}


searchInput.addEventListener(
    "input",
    () => {

        clearButtonVisibility();

        clearTimeout(
            suggestionTimer
        );


        const query =
            searchInput.value.trim();


        if (query.length < 2) {

            hideSuggestions();

            return;

        }


        suggestionTimer =
            setTimeout(
                () => {

                    getSuggestions(
                        query
                    );

                },
                300
            );

    }
);


/* =========================================
   SUGGESTIONS
========================================= */

async function getSuggestions(
    query
) {

    try {

        const params =
            new URLSearchParams({

                action:
                    "opensearch",

                search:
                    query,

                limit:
                    "6",

                namespace:
                    "0",

                format:
                    "json",

                origin:
                    "*"

            });


        const response =
            await fetch(
                `${API}?${params}`
            );


        if (!response.ok) {

            return;

        }


        const data =
            await response.json();


        const names =
            data[1] || [];


        suggestions.innerHTML = "";


        if (!names.length) {

            hideSuggestions();

            return;

        }


        names.forEach(
            name => {

                const item =
                    document.createElement(
                        "div"
                    );

                item.className =
                    "suggestion";

                item.textContent =
                    `🔎 ${name}`;


                item.addEventListener(
                    "click",
                    () => {

                        searchInput.value =
                            name;

                        hideSuggestions();

                        searchWikipedia(
                            name
                        );

                    }
                );


                suggestions.appendChild(
                    item
                );

            }
        );


        suggestions.style.display =
            "block";


    } catch (err) {

        console.error(
            "Suggestion error:",
            err
        );

    }

}


function hideSuggestions() {

    suggestions.style.display =
        "none";

}


/* =========================================
   LOAD MORE
========================================= */

loadMore.addEventListener(
    "click",
    () => {

        if (!currentQuery) {

            return;

        }


        searchWikipedia(
            currentQuery,
            true
        );

    }
);


/* =========================================
   POPULAR BUTTONS
========================================= */

document
    .querySelectorAll(
        ".popular-button"
    )
    .forEach(button => {

        button.addEventListener(
            "click",
            () => {

                const query =
                    button.textContent.trim();

                searchInput.value =
                    query;

                searchWikipedia(
                    query
                );

            }
        );

    });


/* =========================================
   RANDOM ARTICLE
========================================= */

randomBtn.addEventListener(
    "click",
    async () => {

        const oldText =
            randomBtn.textContent;


        randomBtn.disabled =
            true;

        randomBtn.textContent =
            "⏳ Loading...";


        try {

            const params =
                new URLSearchParams({

                    action:
                        "query",

                    generator:
                        "random",

                    grnnamespace:
                        "0",

                    grnlimit:
                        "1",

                    prop:
                        "info",

                    inprop:
                        "url",

                    format:
                        "json",

                    origin:
                        "*"

                });


            const response =
                await fetch(
                    `${API}?${params}`
                );


            if (!response.ok) {

                throw new Error(
                    "Random request failed"
                );

            }


            const data =
                await response.json();


            const pages =
                data.query?.pages
                    ? Object.values(
                        data.query.pages
                    )
                    : [];


            if (
                pages.length &&
                pages[0].fullurl
            ) {

                window.open(
                    pages[0].fullurl,
                    "_blank"
                );

            }


        } catch (err) {

            showError(
                "Unable to load a random article."
            );

        } finally {

            randomBtn.disabled =
                false;

            randomBtn.textContent =
                oldText;

        }

    }
);


/* =========================================
   DARK MODE
========================================= */

themeBtn.addEventListener(
    "click",
    () => {

        document.body.classList.toggle(
            "dark"
        );


        const dark =
            document.body.classList.contains(
                "dark"
            );


        themeBtn.textContent =
            dark
                ? "☀️"
                : "🌙";


        localStorage.setItem(
            "wikiTheme",
            dark
                ? "dark"
                : "light"
        );

    }
);


/* =========================================
   LOAD SAVED THEME
========================================= */

if (
    localStorage.getItem(
        "wikiTheme"
    ) === "dark"
) {

    document.body.classList.add(
        "dark"
    );

    themeBtn.textContent =
        "☀️";

}


/* =========================================
   PAGE NAVIGATION
========================================= */

document
    .querySelectorAll(
        ".menu-button"
    )
    .forEach(button => {

        button.addEventListener(
            "click",
            () => {

                const page =
                    button.dataset.page;


                document
                    .querySelectorAll(
                        ".menu-button"
                    )
                    .forEach(
                        btn =>
                            btn.classList.remove(
                                "active"
                            )
                    );


                button.classList.add(
                    "active"
                );


                showPage(
                    page
                );

            }
        );

    });


function showPage(
    page
) {

    resultsPage.classList.add(
        "hidden"
    );

    historyPage.classList.add(
        "hidden"
    );

    favoritesPage.classList.add(
        "hidden"
    );


    if (page === "results") {

        resultsPage.classList.remove(
            "hidden"
        );

    }


    if (page === "history") {

        historyPage.classList.remove(
            "hidden"
        );

        renderHistory();

    }


    if (page === "favorites") {

        favoritesPage.classList.remove(
            "hidden"
        );

        renderFavorites();

    }

}


/* =========================================
   UI HELPERS
========================================= */

function showLoading() {

    loading.style.display =
        "block";

}


function hideLoading() {

    loading.style.display =
        "none";

}


function showError(
    message
) {

    error.textContent =
        message;

    error.style.display =
        "block";

}


function clearError() {

    error.textContent =
        "";

    error.style.display =
        "none";

}


function showEmpty(
    message
) {

    results.innerHTML = `

        <div class="empty">

            <h3>${message}</h3>

            <p>
                Try searching for another topic.
            </p>

        </div>

    `;

}


/* =========================================
   INITIALIZE
========================================= */

renderHistory();

renderFavorites();

clearButtonVisibility();

console.log(
    "WikiExplorer loaded successfully."
);