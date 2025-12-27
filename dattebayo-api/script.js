// ===== CONFIG & DOM =====
const CONFIG = {
  API_URL: "https://dattebayo-api.onrender.com",
  ITEMS_PER_PAGE: 20,
};

const DOM = {
  grid: document.getElementById("grid"),
  search: document.getElementById("search"),
  modal: document.getElementById("modal"),
  modalJson: document.getElementById("modalJson"),
  btnSearch: document.getElementById("btnSearch"),
  btnReset: document.getElementById("btnReset"),
  btnClearFavorites: document.getElementById("btnClearFavorites"),
};

// ===== STATE =====
const state = {
  allCharacters: [],
  filteredCharacters: [],
  favorites: new Set(JSON.parse(localStorage.getItem("dattebayo_favorites") || "[]")),
  currentPage: 1,
};

// ===== UTILITY FUNCTIONS =====
const Utils = {
  getImage: (char) => {
    if (Array.isArray(char.images) && char.images.length) {
      return char.images[0];
    }
    return "https://via.placeholder.com/400x600?text=No+Image";
  },

  truncate: (text, length) => {
    if (!text) return "";
    if (text.length > length) return text.slice(0, length) + "…";
    return text;
  },

  getDescription: (char) => {
    // Try multiple sources for description/info
    if (char.description) return Utils.truncate(char.description, 80);
    if (char.jutsu && Array.isArray(char.jutsu) && char.jutsu.length) {
      return `Knows ${char.jutsu.length} jutsu`;
    }
    if (char.rank) return `Rank: ${char.rank}`;
    if (char.team) return `Team Member`;
    return "No additional info";
  },

  toggleFavorite: (name) => {
    if (state.favorites.has(name)) {
      state.favorites.delete(name);
    } else {
      state.favorites.add(name);
    }
    localStorage.setItem("dattebayo_favorites", JSON.stringify([...state.favorites]));
  },
};

// ===== EVENT LISTENERS =====
DOM.btnSearch.addEventListener("click", searchCharacters);
DOM.search.addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchCharacters();
});

DOM.btnReset.addEventListener("click", resetSearch);
DOM.btnClearFavorites.addEventListener("click", clearAllFavorites);

DOM.modal.addEventListener("click", (e) => {
  if (e.target.dataset.close !== undefined) {
    DOM.modal.classList.add("hidden");
  }
});

// ===== SEARCH & FILTER =====
async function searchCharacters() {
  DOM.grid.innerHTML = '<div class="loading">Loading characters...</div>';
  const query = DOM.search.value.trim();

  const params = new URLSearchParams({
    page: 1,
    limit: 30,
  });
  if (query) params.set("name", query);

  try {
    const res = await fetch(`${CONFIG.API_URL}/characters?${params}`);
    const data = await res.json();
    state.allCharacters = data.characters || [];
    state.filteredCharacters = state.allCharacters;
    state.currentPage = 1;
    renderCharacters(state.filteredCharacters);
  } catch (err) {
    DOM.grid.innerHTML = `<div class="error">Failed to load characters: ${err.message}</div>`;
  }
}

function resetSearch() {
  DOM.search.value = "";
  state.allCharacters = [];
  state.filteredCharacters = [];
  DOM.grid.innerHTML = '<div class="no-results">Search cleared. Enter a character name to get started!</div>';
}

function clearAllFavorites() {
  if (confirm("Are you sure you want to clear all favorites?")) {
    state.favorites.clear();
    localStorage.removeItem("dattebayo_favorites");
    // Re-render to update star icons
    if (state.filteredCharacters.length > 0) {
      renderCharacters(state.filteredCharacters);
    }
    alert("All favorites cleared!");
  }
}

// ===== RENDERING =====
function renderCharacters(characters) {
  DOM.grid.innerHTML = "";

  if (!characters.length) {
    DOM.grid.innerHTML = '<div class="no-results">No characters found. Try another search.</div>';
    return;
  }

  characters.forEach((char) => {
    const isFavorite = state.favorites.has(char.name);
    const img = Utils.getImage(char);
    const description = Utils.getDescription(char);

    // Build badge info - use clan, village, or role if available
    let badgeContent = "";
    if (char.clan) {
      badgeContent = char.clan;
    } else if (char.village) {
      const villageName = typeof char.village === "string" ? char.village : char.village?.name || "";
      if (villageName) badgeContent = villageName;
    } else if (char.team) {
      badgeContent = "Has Team";
    }

    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-image">
        <img src="${img}" alt="${char.name}">
        <button class="fav-btn ${isFavorite ? "active" : ""}" aria-label="Toggle favorite" title="Add to favorites">★</button>
      </div>
      <div class="card-body">
        <h3 class="name">${char.name}</h3>
        <p class="description">${description}</p>
        <div class="card-footer">
          ${badgeContent ? `<span class="badge">${badgeContent}</span>` : ""}
        </div>
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (!e.target.closest(".fav-btn")) {
        openModal(char);
      }
    });

    card.querySelector(".fav-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      Utils.toggleFavorite(char.name);
      e.target.classList.toggle("active");
    });

    DOM.grid.appendChild(card);
  });
}

// ===== MODAL =====
function openModal(character) {
  DOM.modalJson.textContent = JSON.stringify(character, null, 2);
  DOM.modal.classList.remove("hidden");
}

// ===== INITIALIZATION =====
searchCharacters();
