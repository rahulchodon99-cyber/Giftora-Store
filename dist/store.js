"use strict";

const products = [
  {
    id: "honey-bear", name: "Honey Bear", label: "Plush & Cuddly", price: 899,
    image: "product-bear.webp", color: "#f4d9cc", collections: ["plush", "toys", "birthday"],
    description: "A classic teddy with honey-colored fur, a soft tummy, and a little gingham bow."
  },
  {
    id: "wooden-rainbow", name: "Wooden Rainbow Stacker", label: "Play & Learn", price: 1099,
    image: "product-rainbow.webp", color: "#f9e8ba", collections: ["toys"],
    description: "Six nesting wooden arches to stack, sort, and turn into bridges or tunnels during pretend play."
  },
  {
    id: "lilac-keepsake", name: "Lilac Keepsake Box", label: "Thoughtful Gifts", price: 599,
    image: "product-keepsake.webp", color: "#cee0ed", collections: ["gifts", "birthday"],
    description: "A lilac box finished with a bright ribbon, ready to hold a small gift or a collection of keepsakes."
  },
  {
    id: "floppy-bunny", name: "Floppy-Ear Bunny", label: "Plush & Cuddly", price: 799,
    image: "product-bunny.webp", color: "#dce9d7", collections: ["plush", "toys"],
    description: "An ivory plush bunny with long floppy ears and a pink nose, made for a good cuddle."
  },
  {
    id: "cuddle-duo", name: "Cuddle Duo", label: "Plush & Cuddly", price: 1499,
    image: "collection-plush.webp", color: "#e2ecd8", collections: ["plush", "toys", "gifts"],
    description: "A cream bunny and a little honey-colored teddy, each with its own fabric bow."
  },
  {
    id: "rainbow-ride", name: "Rainbow & Ride Set", label: "Play & Learn", price: 1599,
    image: "collection-play.webp", color: "#dcebf5", collections: ["toys", "gifts"],
    description: "A wooden rainbow and a little rolling car for building roads, bridges, and make-believe towns."
  },
  {
    id: "floral-trio", name: "Floral Gift Box Trio", label: "Thoughtful Gifts", price: 749,
    image: "collection-gifts.webp", color: "#f9e2e8", collections: ["gifts"],
    description: "Three empty gift boxes in floral and polka-dot prints with deep rose and pink ribbons."
  },
  {
    id: "birthday-kit", name: "Pastel Birthday Kit", label: "Birthday Picks", price: 999,
    image: "collection-birthday.webp", color: "#eee4f5", collections: ["gifts", "birthday"],
    description: "Pastel party hats, coordinating balloons, and a small yellow gift box for a birthday table."
  }
];

const collectionNames = {
  featured: "The Gift Edit", all: "All gifts & toys", plush: "Plush & Cuddly",
  toys: "Toys & Play", gifts: "Thoughtful Gifts", birthday: "Birthday Picks"
};
const productById = new Map(products.map((product) => [product.id, product]));
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const maxQuantity = 99;

function readSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The current session remains usable if the browser blocks storage.
  }
}

const savedBag = readSaved("giftora-bag") || {};
const bag = new Map(Object.entries(savedBag).filter(([id, quantity]) =>
  productById.has(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= maxQuantity
));
const savedFavorites = readSaved("giftora-favorites");
const favorites = new Set(Array.isArray(savedFavorites) ? savedFavorites.filter((id) => productById.has(id)) : []);

const grid = document.querySelector("#product-grid");
const catalogTitle = document.querySelector("#catalog-title");
const catalogSubtitle = document.querySelector("#catalog-subtitle");
const toolbar = document.querySelector("#catalog-toolbar");
const sort = document.querySelector("#sort-products");
const dialog = document.querySelector("#shop-dialog");
const panelTitle = document.querySelector("#dialog-title");
const panelBody = document.querySelector("#panel-body");
const panelFooter = document.querySelector("#panel-footer");
const toast = document.querySelector("#toast");
const closeButton = dialog.querySelector('button[aria-label="Close"]');

let collection = "featured";
let view = "";
let productInView = null;
let toastTimer;

function icon(name, extraClass = "") {
  return `<svg class="icon ${extraClass}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function favoriteButton(product, className) {
  return `<button class="${className}" type="button" data-favorite="${product.id}" aria-label="Save ${product.name} to favorites" aria-pressed="${favorites.has(product.id)}">${icon("heart", "heart-icon")}</button>`;
}

function renderCatalog() {
  const featured = collection === "featured";
  const items = featured ? products.slice(0, 4) : products.filter((product) =>
    collection === "all" || product.collections.includes(collection)
  );
  if (sort.value === "low") items.sort((a, b) => a.price - b.price);
  if (sort.value === "high") items.sort((a, b) => b.price - a.price);

  catalogTitle.textContent = collectionNames[collection];
  catalogSubtitle.textContent = featured ? "A few favorites for little celebrations." : `${items.length} ${items.length === 1 ? "item" : "items"}`;
  toolbar.hidden = featured;
  document.querySelector("#see-all").hidden = !featured;
  toolbar.querySelectorAll("[data-filter]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.filter === collection))
  );
  document.querySelectorAll(".main-nav [data-filter]").forEach((link) => {
    if (link.dataset.filter === collection) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });

  grid.innerHTML = items.map((product) => `
    <article class="product">
      <button class="product-image" type="button" data-detail="${product.id}" aria-label="View ${product.name}" style="--tile: ${product.color}">
        <img src="assets/${product.image}" alt="" width="600" height="600" loading="lazy">
      </button>
      ${favoriteButton(product, "icon-button favorite-button")}
      <div class="product-body">
        <p class="product-label">${product.label}</p>
        <h3><button class="product-name" type="button" data-detail="${product.id}">${product.name}</button></h3>
        <div class="price-row">
          <span>${money.format(product.price)}</span>
          <button class="icon-button quick-add" type="button" data-add="${product.id}" aria-label="Add ${product.name} to bag">${icon("plus")}</button>
        </div>
      </div>
    </article>`).join("");
}

function updateBagCount() {
  const count = [...bag.values()].reduce((total, quantity) => total + quantity, 0);
  document.querySelector("#bag-count").textContent = count;
  document.querySelector(".bag-button").setAttribute("aria-label", `Shopping bag, ${count} ${count === 1 ? "item" : "items"}`);
}

function announce(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("visible");
    toast.textContent = "";
  }, 2400);
}

function changeQuantity(id, quantity) {
  if (quantity <= 0) bag.delete(id);
  else bag.set(id, Math.min(quantity, maxQuantity));
  save("giftora-bag", Object.fromEntries(bag));
  updateBagCount();
}

function productList(items, mode) {
  return `<ul class="panel-list">${items.map((product) => {
    const quantity = bag.get(product.id);
    let controls = "";
    if (mode === "bag") {
      controls = `<div class="quantity" aria-label="Quantity for ${product.name}">
        <button type="button" class="icon-button" data-quantity="-1" data-product="${product.id}" aria-label="Decrease quantity of ${product.name}" ${quantity <= 1 ? "disabled" : ""}>${icon("minus")}</button>
        <span aria-live="polite">${quantity}</span>
        <button type="button" class="icon-button" data-quantity="1" data-product="${product.id}" aria-label="Increase quantity of ${product.name}" ${quantity >= maxQuantity ? "disabled" : ""}>${icon("plus")}</button>
      </div>`;
    } else if (mode === "favorites") {
      controls = favoriteButton(product, "icon-button");
    } else if (mode === "checkout") {
      controls = `<strong>${money.format(product.price * quantity)}</strong>`;
    }
    return `<li class="panel-item">
      <img src="assets/${product.image}" alt="" width="65" height="65">
      <div class="panel-item-info">
        ${mode === "checkout" ? `<strong>${product.name}</strong>` : `<button class="product-name" type="button" data-detail="${product.id}">${product.name}</button>`}
        <p>${money.format(product.price)}${mode === "checkout" ? ` × ${quantity}` : ""}</p>
        ${mode === "bag" ? `<button type="button" class="remove" data-remove="${product.id}" aria-label="Remove ${product.name} from bag">Remove</button>` : ""}
      </div>
      ${controls}
    </li>`;
  }).join("")}</ul>`;
}

function emptyState(name, message) {
  return `<div class="panel-empty">${icon(name)}<p>${message}</p><button class="button outline" type="button" data-filter="all">Browse gifts & toys</button></div>`;
}

function searchProducts(query) {
  const results = panelBody.querySelector("#search-results");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = words.length ? products.filter((product) => {
    const searchable = [product.name, product.label, product.description, ...product.collections].join(" ").toLowerCase();
    return words.every((word) => searchable.includes(word));
  }) : products.slice(0, 4);

  const label = words.length ? `${matches.length} ${matches.length === 1 ? "result" : "results"}` : "Featured gifts";
  results.innerHTML = `<p class="panel-note" role="status">${label}</p>${matches.length ? productList(matches, "search") : "<p>Try a search like “teddy”, “rainbow”, or “birthday”.</p>"}`;
}

function renderPanel() {
  panelFooter.hidden = true;
  panelFooter.innerHTML = "";

  if (view === "search") {
    panelTitle.textContent = "Find a gift";
    panelBody.innerHTML = `<form class="search-form" role="search">
      ${icon("search")}<label class="visually-hidden" for="product-search">Search the catalogue</label>
      <input id="product-search" type="search" placeholder="Try “teddy” or “birthday”" autocomplete="off">
    </form><div id="search-results"></div>`;
    const input = panelBody.querySelector("input");
    input.addEventListener("input", () => searchProducts(input.value));
    panelBody.querySelector("form").addEventListener("submit", (event) => {
      event.preventDefault();
      searchProducts(input.value);
    });
    searchProducts("");
  } else if (view === "favorites") {
    panelTitle.textContent = "Your favorites";
    const saved = [...favorites].map((id) => productById.get(id));
    panelBody.innerHTML = saved.length ? productList(saved, "favorites") : emptyState("heart", "Tap a heart to save a gift here.");
  } else if (view === "detail") {
    const product = productInView;
    panelTitle.textContent = product.name;
    panelBody.innerHTML = `<img class="detail-image" src="assets/${product.image}" alt="${product.name}" width="600" height="600">
      <p class="product-label">${product.label}</p><p class="detail-price">${money.format(product.price)}</p><p>${product.description}</p>`;
    panelFooter.innerHTML = `<button class="button primary" type="button" data-add="${product.id}">Add to bag</button>
      <button class="button outline" type="button" data-open="bag">View bag</button>`;
    panelFooter.hidden = false;
  } else {
    const isCheckout = view === "checkout";
    const items = [...bag.keys()].map((id) => productById.get(id));
    const total = items.reduce((sum, product) => sum + product.price * bag.get(product.id), 0);
    panelTitle.textContent = isCheckout ? "Order preview" : "Your shopping bag";
    panelBody.innerHTML = items.length ? `${isCheckout ?
      '<p class="checkout-note"><strong>Demo checkout</strong>You can review your selection here. Payments and order fulfillment are unavailable.</p>' :
      ""}${productList(items, view)}` : emptyState("bag", "Your bag is empty.");
    if (items.length) {
      panelFooter.innerHTML = `<p class="subtotal"><span>Subtotal</span><span>${money.format(total)}</span></p>${
        isCheckout ? '<button class="button outline" type="button" data-open="bag">Back to bag</button>' :
        '<button class="button primary" type="button" data-open="checkout">Review order</button>'}`;
      panelFooter.hidden = false;
    }
  }
}

function openPanel(nextView, product = null) {
  view = nextView;
  productInView = product;
  renderPanel();
  if (!dialog.open) dialog.showModal();
  panelBody.scrollTop = 0;
  if (view === "search") panelBody.querySelector("input").focus();
  else closeButton.focus();
}

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.addEventListener("click", (event) => {
  const control = event.target.closest("button, a");
  if (!control) return;
  const action = control.dataset;

  if (action.filter && Object.hasOwn(collectionNames, action.filter)) {
    event.preventDefault();
    const fromToolbar = toolbar.contains(control);
    const fromPanel = dialog.contains(control);
    if (fromPanel) dialog.close();
    collection = action.filter;
    if (!fromToolbar) sort.value = "featured";
    renderCatalog();
    if (!fromToolbar) {
      catalogTitle.tabIndex = -1;
      catalogTitle.focus({ preventScroll: true });
      document.querySelector("#catalog").scrollIntoView();
    }
  } else if (action.open) {
    openPanel(action.open);
  } else if (action.detail) {
    openPanel("detail", productById.get(action.detail));
  } else if (action.favorite) {
    const id = action.favorite;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    save("giftora-favorites", [...favorites]);
    document.querySelectorAll(`[data-favorite="${id}"]`).forEach((button) =>
      button.setAttribute("aria-pressed", String(favorites.has(id)))
    );
    if (dialog.open && view === "favorites") {
      renderPanel();
      (panelBody.querySelector("[data-favorite], .button") || closeButton).focus();
    }
  } else if (action.add) {
    const currentQuantity = bag.get(action.add) || 0;
    const product = productById.get(action.add);
    changeQuantity(action.add, currentQuantity + 1);
    const message = currentQuantity === maxQuantity ? "Maximum quantity reached." : `${product.name} added to your bag.`;
    if (dialog.open && view === "detail") {
      let status = panelBody.querySelector("[role='status']");
      if (!status) {
        status = document.createElement("p");
        status.className = "panel-note";
        status.setAttribute("role", "status");
        panelBody.append(status);
      }
      status.textContent = message;
    } else {
      announce(message);
    }
  } else if (action.quantity || action.remove) {
    const id = action.product || action.remove;
    changeQuantity(id, action.remove ? 0 : bag.get(id) + Number(action.quantity));
    renderPanel();
    const nextControl = panelBody.querySelector(`[data-product="${id}"][data-quantity="${action.quantity}"]:enabled`)
      || panelBody.querySelector(`[data-product="${id}"]:enabled`)
      || panelBody.querySelector(".product-name, .button")
      || closeButton;
    nextControl.focus();
  }
});

sort.addEventListener("change", renderCatalog);
updateBagCount();
renderCatalog();
