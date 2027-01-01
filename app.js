// Mouvement au scroll LEMM
(() => {
  const targets = document.querySelectorAll(
    ".hero-copy > *, .hero-image-frame, main .section-heading, main article, main .photo-frame, main details, .trust-item, .review-card, .faq-item"
  );
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("lemm-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  targets.forEach((el, i) => {
    el.classList.add("lemm-reveal");
    el.style.transitionDelay = `${(i % 3) * 90}ms`;
    observer.observe(el);
  });
})();// Change these values here; GitHub Pages does not provide a shared settings database.
const SHOP = {
  name: "LEMM Shop",
  city: "Brazzaville",
  whatsapp: "242069043755",
  phoneDisplay: "06 904 37 55",
  currency: "FCFA",
  delivery: "Livraison à domicile à Brazzaville",
  products: [
    {
      id: "marron",
      name: "Stylo à sourcils SUAKE 4 pointes",
      shade: "Marron",
      price: 3500,
      swatch: "#70442f",
      image: "assets/product-marron.png",
      alt: "Stylo SUAKE marron, vu en entier avec sa pointe quatre traits",
    },
    {
      id: "noir",
      name: "Stylo à sourcils SUAKE 4 pointes",
      shade: "Noir",
      price: 3000,
      swatch: "#211c1a",
      image: "assets/product-noir.png",
      alt: "Stylo SUAKE noir, vu en entier avec sa pointe quatre traits",
    },
  ],
};

const STORAGE_KEYS = {
  cart: "lemm-shop-cart-v1",
  favorites: "lemm-shop-favorites-v1",
};

const productGrid = document.querySelector("#product-grid");
const emptyState = document.querySelector("#empty-state");
const resultsCount = document.querySelector("#results-count");
const cartDialog = document.querySelector("#cart-dialog");
const assistantDialog = document.querySelector("#assistant-dialog");
const toast = document.querySelector("#toast");

const state = {
  cart: readStorage(STORAGE_KEYS.cart, {}),
  favorites: new Set(readStorage(STORAGE_KEYS.favorites, [])),
  favoritesOnly: false,
  selectedShade: "marron",
  replying: false,
  toastTimer: null,
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    if (key === STORAGE_KEYS.cart) {
      return Object.fromEntries(
        Object.entries(value).filter(([id, count]) =>
          SHOP.products.some((product) => product.id === id) &&
          Number.isInteger(count) &&
          count > 0
        ),
      );
    }
    if (key === STORAGE_KEYS.favorites && Array.isArray(value)) {
      return value.filter((id) => SHOP.products.some((product) => product.id === id));
    }
  } catch {
    showToast("Les données enregistrées n’ont pas pu être lues.");
  }
  return fallback;
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    showToast("Enregistrement indisponible dans ce navigateur.");
    return false;
  }
}

function formatPrice(amount) {
  return `${new Intl.NumberFormat("fr-FR").format(amount)} ${SHOP.currency}`;
}

function getProduct(id) {
  return SHOP.products.find((product) => product.id === id);
}

function renderProducts() {
  const visible = SHOP.products.filter((product) => {
    return !state.favoritesOnly || state.favorites.has(product.id);
  });
  const product = visible.find((item) => item.id === state.selectedShade) || visible[0];

  productGrid.innerHTML = product ? `
    <article class="product-card">
      <div class="product-media" data-shade="${product.id}">
        <img class="product-image" src="${product.image}" alt="${product.alt}" loading="lazy" />
        <span class="product-tag">Disponible</span>
        <button class="favorite-button" type="button" data-favorite="${product.id}" aria-label="${state.favorites.has(product.id) ? "Retirer" : "Ajouter"} ${product.shade} des favoris" aria-pressed="${state.favorites.has(product.id)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.7c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.6Z"/></svg>
        </button>
      </div>
      <div class="product-info">
        <p class="product-category">Sourcils · SUAKE</p>
        <div class="product-title-row">
          <h3>${product.name}</h3>
          <p class="product-price">${formatPrice(product.price)}</p>
        </div>
        <p class="product-description">4 pointes · Effet naturel · Waterproof</p>
        <div class="product-options">
          <span>Choisissez une teinte</span>
          <div class="shade-options" role="group" aria-label="Choisir la teinte">
            ${visible.map((variant) => `
              <button class="shade-option" type="button" data-select-shade="${variant.id}" aria-pressed="${variant.id === product.id}">
                <i class="swatch-dot" style="--swatch:${variant.swatch}" aria-hidden="true"></i>
                <span>${variant.shade}</span>
                <strong>${formatPrice(variant.price)}</strong>
              </button>
            `).join("")}
          </div>
        </div>
        <div class="product-actions">
          <a class="button button-outline" href="#product-gallery">Voir les photos</a>
          <button class="button button-dark" type="button" data-add="${product.id}">Ajouter au panier <span aria-hidden="true">+</span></button>
        </div>
      </div>
    </article>
  ` : "";

  emptyState.hidden = Boolean(product);
  productGrid.hidden = !product;
  const countText = state.favoritesOnly
    ? `Favoris (${visible.length})`
    : `${visible.length} ${visible.length === 1 ? "teinte disponible" : "teintes disponibles"}`;
  resultsCount.textContent = countText;
  document.querySelector("#favorite-count").textContent = state.favorites.size;
  document.querySelector("#favorites-toggle").setAttribute("aria-pressed", String(state.favoritesOnly));
}

function renderCart() {
  const entries = Object.entries(state.cart).filter(([, quantity]) => quantity > 0);
  const totalCount = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  const total = entries.reduce((sum, [id, quantity]) => sum + getProduct(id).price * quantity, 0);
  document.querySelector("#cart-count").textContent = totalCount;
  const body = document.querySelector("#cart-body");
  const footer = document.querySelector("#cart-footer");

  if (!entries.length) {
    body.innerHTML = `<div class="cart-empty"><strong>Votre panier est vide.</strong>Ajoutez une teinte pour préparer votre commande.</div>`;
    footer.innerHTML = `<a class="button button-dark" href="#produits" data-close-cart>Découvrir les produits <span aria-hidden="true">→</span></a>`;
    return;
  }

  body.innerHTML = entries.map(([id, quantity]) => {
    const product = getProduct(id);
    return `
      <article class="cart-item">
        <img src="${product.image}" alt="" />
        <div>
          <h3>${product.shade}</h3>
          <p>${formatPrice(product.price)} · Stylo SUAKE</p>
          <div class="quantity-control" aria-label="Quantité de ${product.shade}">
            <button type="button" data-quantity="${id}" data-step="-1" aria-label="Diminuer ${product.shade}">−</button>
            <span>${quantity}</span>
            <button type="button" data-quantity="${id}" data-step="1" aria-label="Augmenter ${product.shade}">+</button>
          </div>
        </div>
        <button class="remove-item" type="button" data-remove="${id}" aria-label="Retirer ${product.shade} du panier">×</button>
      </article>
    `;
  }).join("");

  footer.innerHTML = `
    <div class="cart-total"><span>Total estimé</span><span>${formatPrice(total)}</span></div>
    <a class="button button-dark" href="${makeOrderUrl(entries)}" target="_blank" rel="noopener noreferrer">Commander sur WhatsApp <span aria-hidden="true">↗</span></a>
    <p class="cart-note">Livraison à domicile à Brazzaville · Paiement à la livraison. La disponibilité sera confirmée avec la boutique.</p>
  `;
}

function makeOrderUrl(entries) {
  const lines = entries.map(([id, quantity]) => {
    const product = getProduct(id);
    return `• ${product.name} — ${product.shade} × ${quantity} : ${formatPrice(product.price * quantity)}`;
  });
  const total = entries.reduce((sum, [id, quantity]) => sum + getProduct(id).price * quantity, 0);
  const message = [
    `Bonjour ${SHOP.name} ! Je souhaite commander :`,
    ...lines,
    `Total estimé : ${formatPrice(total)}`,
    "Merci de confirmer la disponibilité, les modalités et le délai de livraison à Brazzaville.",
  ].join("\n");
  return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(message)}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function addToCart(id) {
  if (!getProduct(id)) return;
  state.cart[id] = (state.cart[id] || 0) + 1;
  writeStorage(STORAGE_KEYS.cart, state.cart);
  renderCart();
  showToast(`${getProduct(id).shade} ajouté au panier.`);
}

function toggleFavorite(id) {
  if (!getProduct(id)) return;
  if (state.favorites.has(id)) {
    state.favorites.delete(id);
    showToast(`${getProduct(id).shade} retiré des favoris.`);
  } else {
    state.favorites.add(id);
    showToast(`${getProduct(id).shade} ajouté aux favoris.`);
  }
  writeStorage(STORAGE_KEYS.favorites, [...state.favorites]);
  renderProducts();
}

function getAssistantAnswer(question) {
  const text = question.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const answers = [];
  const asksPrice = /\b(prix|combien|cout|tarif|coute)\b/.test(text);
  const asksDelivery = /\b(livraison|livrer|livrez|zone|delai|frais)\b/.test(text);
  const asksPayment = /\b(paiement|payer|paie|payement|especes|cash)\b/.test(text);
  const asksOrder = /\b(commander|commande|acheter|achat|panier|reserver)\b/.test(text);
  const asksStock = /\b(stock|disponible|disponibilite|quantite|reste)\b/.test(text);
  const asksWear = /\b(waterproof|impermeable|tenue|24\s*h|24\s*heures)\b/.test(text);
  const asksReturns = /\b(retour|remboursement|echange|echanger)\b/.test(text);
  const asksIngredients = /\b(ingredient|composition|allergie|allergique)\b/.test(text);
  const asksChoice = /\b(choisir|conseil|quelle teinte|couleur|naturel)\b/.test(text);
  const asksMarron = /\bmarron\b/.test(text);
  const asksNoir = /\bnoir\b/.test(text);

  if (/^\s*(bonjour|bonsoir|salut|coucou)\b/.test(text) && !asksPrice && !asksDelivery && !asksPayment && !asksOrder) {
    answers.push("Bonjour ! Je peux vous aider pour les teintes, les prix, la livraison et les commandes.");
  }
  if (asksPrice) {
    if (asksMarron && !asksNoir) {
      answers.push(`Marron : ${formatPrice(getProduct("marron").price)}.`);
    } else if (asksNoir && !asksMarron) {
      answers.push(`Noir : ${formatPrice(getProduct("noir").price)}.`);
    } else {
      answers.push(`Marron : ${formatPrice(getProduct("marron").price)} ; Noir : ${formatPrice(getProduct("noir").price)}.`);
    }
  }
  if (asksChoice) {
    answers.push("Marron donne un rendu plus doux ; Noir une définition plus marquée.");
  }
  if (asksWear) {
    answers.push("Le stylo est annoncé waterproof, avec une tenue pouvant aller jusqu’à 24 heures ; ce n’est pas une garantie.");
  }
  if (asksDelivery) {
    answers.push("La livraison à domicile est proposée à Brazzaville. La zone, le délai et les frais éventuels sont à confirmer avec la boutique.");
  }
  if (asksPayment) {
    answers.push("Le paiement se fait à la livraison ; la boutique confirme les modalités sur WhatsApp.");
  }
  if (asksOrder) {
    answers.push("Choisissez une teinte, ajoutez-la au panier, puis envoyez la commande préremplie sur WhatsApp pour confirmation.");
  }
  if (asksStock) {
    answers.push("Je ne peux pas confirmer le stock ; la boutique vous le confirmera sur WhatsApp.");
  }
  if (asksReturns || asksIngredients) {
    answers.push(`Je n’ai pas cette information. Contactez LEMM Shop au ${SHOP.phoneDisplay} pour une réponse fiable.`);
  }
  if (!answers.length) {
    answers.push(`Je n’ai pas cette information. Contactez LEMM Shop au ${SHOP.phoneDisplay} pour une réponse fiable.`);
  }

  return answers.slice(0, 3).join(" ");
}

function addChatMessage(text, isUser = false) {
  const message = document.createElement("p");
  message.className = `chat-bubble${isUser ? " user" : ""}`;
  message.textContent = text;
  const messages = document.querySelector("#chat-messages");
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
}

async function sendChatMessage(question) {
  const trimmed = question.trim();
  if (!trimmed || state.replying) return;
  addChatMessage(trimmed, true);
  state.replying = true;
  const form = document.querySelector("#chat-form");
  const input = document.querySelector("#chat-input");
  const submit = form.querySelector('button[type="submit"]');
  const quickQuestions = document.querySelectorAll(".quick-questions button");
  const typing = document.createElement("p");
  typing.className = "chat-bubble chat-bubble-typing";
  typing.setAttribute("role", "status");
  typing.setAttribute("aria-label", "L’assistante est en train d’écrire");
  for (let index = 0; index < 3; index += 1) {
    const dot = document.createElement("span");
    dot.className = "typing-dot";
    dot.setAttribute("aria-hidden", "true");
    typing.append(dot);
  }
  document.querySelector("#chat-messages").append(typing);
  submit.disabled = true;
  input.disabled = true;
  quickQuestions.forEach((button) => {
    button.disabled = true;
  });

  let answer;
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: trimmed }),
    });
    const result = await response.json();
    if (!response.ok || typeof result.message !== "string" || !result.message.trim()) {
      throw new Error(result.error || "Assistant unavailable");
    }
    answer = result.message.trim();
  } catch {
    answer = getAssistantAnswer(trimmed);
    showToast("L’IA est momentanément indisponible ; une réponse rapide est affichée.");
  } finally {
    typing.remove();
    state.replying = false;
    submit.disabled = false;
    input.disabled = false;
    quickQuestions.forEach((button) => {
      button.disabled = false;
    });
    input.focus();
  }

  addChatMessage(formatAssistantReply(answer));
}

function formatAssistantReply(reply) {
  return reply
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/<((?:https?:\/\/)[^>]+)>/g, "$1")
    .trim();
}

productGrid.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.dataset.selectShade) {
    state.selectedShade = target.dataset.selectShade;
    renderProducts();
  }
  if (target.dataset.add) addToCart(target.dataset.add);
  if (target.dataset.favorite) toggleFavorite(target.dataset.favorite);
});

document.querySelector("#cart-body").addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.dataset.quantity) {
    const id = target.dataset.quantity;
    state.cart[id] = (state.cart[id] || 0) + Number(target.dataset.step);
    if (state.cart[id] <= 0) delete state.cart[id];
    writeStorage(STORAGE_KEYS.cart, state.cart);
    renderCart();
  }
  if (target.dataset.remove) {
    delete state.cart[target.dataset.remove];
    writeStorage(STORAGE_KEYS.cart, state.cart);
    renderCart();
    showToast("Produit retiré du panier.");
  }
});

document.querySelector("#cart-footer").addEventListener("click", (event) => {
  if (event.target.closest("[data-close-cart]")) cartDialog.close();
});

document.querySelector(".favorites-reset").addEventListener("click", () => {
  state.favoritesOnly = false;
  state.selectedShade = "marron";
  renderProducts();
});

document.querySelector("#favorites-toggle").addEventListener("click", (event) => {
  state.favoritesOnly = !state.favoritesOnly;
  event.currentTarget.setAttribute("aria-pressed", String(state.favoritesOnly));
  document.querySelector("#produits").scrollIntoView({ behavior: "smooth" });
  renderProducts();
});

document.querySelectorAll(".cart-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    renderCart();
    cartDialog.showModal();
  });
});

document.querySelectorAll(".dialog-close").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

document.querySelector("#assistant-open").addEventListener("click", () => assistantDialog.showModal());
document.querySelector("#chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#chat-input");
  sendChatMessage(input.value);
  input.value = "";
});
document.querySelector(".quick-questions").addEventListener("click", (event) => {
  const button = event.target.closest("[data-question]");
  if (button) sendChatMessage(button.dataset.question);
});

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Ouvrir le menu" : "Fermer le menu");
  primaryNav.classList.toggle("is-open", !isOpen);
});
primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Ouvrir le menu");
    primaryNav.classList.remove("is-open");
  }
});

document.querySelector("#current-year").textContent = new Date().getFullYear();
renderProducts();
renderCart();
