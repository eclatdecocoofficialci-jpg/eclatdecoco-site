/* =========================================================
   ÉCLAT DE COCO OFFICIAL — SCRIPT.JS
   Panier compact, formats, catégories et commandes EmailJS
   Remplace entièrement l'ancien script.js.
   ========================================================= */

// Une panne de chargement d'EmailJS ne doit pas bloquer le panier.
try {
  if (typeof emailjs !== "undefined" && typeof emailjs.init === "function") {
    emailjs.init({ publicKey: "wSP62MSM78UlgV4eF" });
  } else {
    console.warn("EmailJS n'est pas chargé. Le panier reste utilisable.");
  }
} catch (error) {
  console.error("Initialisation EmailJS :", error);
}

function readCartSafely() {
  try {
    const saved = JSON.parse(localStorage.getItem("cart") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("Lecture du panier impossible :", error);
    return [];
  }
}

let cart = readCartSafely();
let total = 0;

// Plafonds provisoires, et non inventaire synchronisé entre clientes.
const stock = {
  "Bissap Rosé": 100,
  "Curcuma Doré": 100,
  "Pétales de Bissap": 100,
  "Rose & Vanille": 100,
  "Douceur de Coco": 100,
  "Câlin d’Orange": 100,
  "Élixir de Ruche": 100,
  "Organique Pur Olive": 100,
  "Éclat de Laurier": 100,
  "Éclat de Romarin": 100,
  "Masque Capillaire Nourrissant": 100,
  "Baby Rose": 100,
  "Bubble Gum": 100,
  "Lotion Câlin d’Orange": 100,
  "El Mango": 100,
  "Velours de Café": 100,
  "Rose & Vanille Butter": 100,
  "Bubble Gum Butter": 100,
  "Calin d’Orange Butter": 100,
  "El Mango Butter": 100,
  "Eclat Naturel Coco Butter": 100,
  "Délice de Mangue": 100,
  "Cafféchino": 100,
  "Sérum Anti-Pellicules": 100,
  "Sérum Royal Ivoirien": 100,
  "The Revolution of She": 100,
  "Nuage Hydratant": 100,
  "Cheesecake Fondant": 100
};

// Format par défaut depuis la carte du catalogue.
// Dans product.html, la cliente peut choisir un autre format.
const formatsCatalogue = {
  "Rose & Vanille Butter": { size: "250 g", price: 10000 },
  "Bubble Gum Butter": { size: "250 g", price: 10000 },
  "Calin d’Orange Butter": { size: "250 g", price: 10000 },
  "El Mango Butter": { size: "250 g", price: 10000 },
  "Eclat Naturel Coco Butter": { size: "250 g", price: 10000 },
  "Baby Rose": { size: "100 ml", price: 5000 },
  "Bubble Gum": { size: "100 ml", price: 5000 },
  "Lotion Câlin d’Orange": { size: "100 ml", price: 5000 },
  "El Mango": { size: "100 ml", price: 5000 }
};

function productBaseName(name) {
  const names = Object.keys(formatsCatalogue);
  return names.find(base => name === base || name.startsWith(base + " — ")) || name;
}

function formatNameFromCatalog(name) {
  const option = formatsCatalogue[name];
  return option ? name + " — " + option.size : name;
}

function persistCart() {
  try {
    localStorage.setItem("cart", JSON.stringify(cart));
    return true;
  } catch (error) {
    console.error("Sauvegarde du panier impossible :", error);
    alert("Impossible d'enregistrer le panier pour le moment.");
    return false;
  }
}

function normalizeOldCart() {
  let changed = false;
  cart.forEach(item => {
    if (typeof item.name !== "string") return;
    const option = formatsCatalogue[item.name];
    if (option) {
      item.name = item.name + " — " + option.size;
      item.price = option.price;
      changed = true;
    }
  });

  if (changed) {
    const merged = [];
    cart.forEach(item => {
      const existing = merged.find(row => row.name === item.name);
      if (existing) {
        existing.quantity = (Number(existing.quantity) || 0) +
          (Number(item.quantity) || 0);
      } else {
        merged.push(item);
      }
    });
    cart = merged;
    persistCart();
  }
}

function findStockLimit(name) {
  const base = productBaseName(name);
  const card = Array.from(document.querySelectorAll(".product-card.product[data-name]"))
    .find(element => element.dataset.name === base);
  const declared = card ? card.getAttribute("data-stock") : null;
  if (declared !== null && /^\d+$/.test(declared)) return Number(declared);
  return stock[base] ?? 999;
}

function quantityForProduct(name) {
  const base = productBaseName(name);
  if (formatsCatalogue[base]) {
    return cart.reduce((sum, item) => {
      const matches = productBaseName(String(item.name)) === base;
      return sum + (matches ? Number(item.quantity) || 0 : 0);
    }, 0);
  }
  return cart.reduce((sum, item) =>
    sum + (item.name === name ? Number(item.quantity) || 0 : 0), 0);
}

function closeDrawers() {
  ["sideMenu", "cartDrawer", "drawerBg"].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.classList.remove("active");
  });
}

function openMenu() {
  closeDrawers();
  document.getElementById("sideMenu")?.classList.add("active");
  document.getElementById("drawerBg")?.classList.add("active");
}

function openCart() {
  closeDrawers();
  const drawer = document.getElementById("cartDrawer");
  if (!drawer) {
    console.error("Élément #cartDrawer introuvable dans shop.html");
    return;
  }
  renderCart();
  drawer.classList.add("active");
  document.getElementById("drawerBg")?.classList.add("active");
}

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const badge = document.getElementById("cartCount");
  if (badge) badge.textContent = count;
}

function filterProducts(category, btn) {
  const products = document.querySelectorAll(
    ".product-card.product, .custom-section.product"
  );
  const mainHero = document.querySelector(".hero");
  const lotionHero = document.getElementById("lotionHero");
  const maskHero = document.getElementById("maskHero");
  const butterHero = document.getElementById("butterHero");
  const scrubHero = document.getElementById("scrubHero");
  const cremeHero = document.getElementById("cremeHero");
  const bestSellers = document.querySelector(".best-sellers");
  const collectionTitle = document.querySelector(".collection-title");

  products.forEach(product => {
    product.style.display =
      category === "all" || product.dataset.category === category ? "block" : "none";
  });

  [lotionHero, maskHero, butterHero, scrubHero, cremeHero].forEach(hero => {
    hero?.classList.remove("active");
  });

  if (mainHero) {
    mainHero.style.display =
      category === "all" || category === "savons" ? "flex" : "none";
  }

  if (bestSellers) {
    bestSellers.style.display =
      category === "all" || category === "savons" ? "block" : "none";
  }

  const heroByCategory = {
    lotions: lotionHero,
    masques: maskHero,
    beurres: butterHero,
    scrubs: scrubHero,
    creme: cremeHero
  };
  if (heroByCategory[category]) heroByCategory[category].classList.add("active");

  document.querySelectorAll(".menu-list button").forEach(button => {
    button.classList.remove("active");
  });
  if (btn) btn.classList.add("active");

  if (collectionTitle) {
    collectionTitle.style.display = category === "personnaliser" ? "none" : "block";
  }

  const activeHero = heroByCategory[category] || mainHero;
  if (activeHero) {
    window.scrollTo({
      top: Math.max(0, activeHero.offsetTop - 80),
      behavior: "smooth"
    });
  }
  closeDrawers();
}

function removeItem(indexOrName) {
  if (typeof indexOrName === "number" && Number.isInteger(indexOrName)) {
    cart.splice(indexOrName, 1);
  } else {
    cart = cart.filter(item => item.name !== indexOrName);
  }
  if (persistCart()) renderCart();
}

function changeQty(name, price, change) {
  const base = productBaseName(name);
  const option = formatsCatalogue[name];
  const itemName = formatNameFromCatalog(name);
  const itemPrice = option ? option.price : Number(price);
  const item = cart.find(product => product.name === itemName);
  const current = item ? Number(item.quantity) || 0 : 0;

  if (change > 0 && quantityForProduct(itemName) >= findStockLimit(itemName)) {
    alert("Ce produit est en rupture de stock ou la quantité maximale est atteinte.");
    return false;
  }
  if (change < 0 && !item) return false;

  if (item) {
    item.quantity = current + change;
    if (item.quantity <= 0) cart = cart.filter(product => product !== item);
  } else if (change > 0) {
    cart.push({ name: itemName, price: itemPrice, quantity: 1 });
  }

  if (!persistCart()) return false;

  if (change > 0 && typeof gtag === "function") {
    gtag("event", "add_to_cart", {
      currency: "XOF",
      value: itemPrice,
      items: [{ item_name: itemName, price: itemPrice, quantity: 1 }]
    });
  }
  renderCart();
  return true;
}

// Encodage des noms pour affichage dans le panier.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, symbol => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[symbol]);
}

function renderCart() {
  const cartItems = document.getElementById("cartItems");
  const totalEl = document.getElementById("total");
  if (!cartItems) return;

  cartItems.innerHTML = "";
  total = 0;

  document.querySelectorAll(".qty-box span").forEach(span => {
    span.textContent = "0";
  });

  if (cart.length === 0) {
    cartItems.innerHTML = "<p>Votre panier est vide.</p>";
  }

  cart.forEach((item, index) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    const subtotal = price * quantity;
    total += subtotal;

    const qtySpan = document.getElementById("qty-" + item.name);
    if (qtySpan) qtySpan.textContent = quantity;

    // Une ligne par article ; les formats restent visibles dans le nom.
    const label = escapeHtml(item.name);
    const format = item.format || item.size;
    const displayedName = format && !String(item.name).includes(String(format))
      ? label + " — " + escapeHtml(format) : label;

    cartItems.insertAdjacentHTML("beforeend", `
      <div class="cart-item cart-item-row">
        <span class="cart-item-name">${displayedName}</span>
        <span class="cart-item-quantity">×${quantity}</span>
        <strong class="cart-item-subtotal">${subtotal.toLocaleString("fr-FR")} FCFA</strong>
        <button type="button" class="remove-btn" data-cart-index="${index}"
          aria-label="Supprimer cet article">×</button>
      </div>
    `);
  });

  // Éviter les noms de produit injectés dans onclick : index fiable.
  cartItems.querySelectorAll("button[data-cart-index]").forEach(button => {
    button.addEventListener("click", function () {
      removeItem(Number(button.dataset.cartIndex));
    });
  });

  if (totalEl) totalEl.textContent = "Total : " + total.toLocaleString("fr-FR") + " FCFA";
  updateCartCount();
}

function addProductFromCard(button, name, price) {
  const selectedName = formatNameFromCatalog(name);
  const previous = cart.find(item => item.name === selectedName)?.quantity || 0;
  const added = changeQty(name, price, 1);
  const current = cart.find(item => item.name === selectedName)?.quantity || 0;

  if (added && current > previous && button) {
    button.textContent = "Ajouté au panier ✓";
    clearTimeout(button._confirmationTimer);
    button._confirmationTimer = setTimeout(function () {
      button.textContent = "Ajouter au panier";
    }, 1500);
  }
}

function confirmOrder() {
  const nameInput = document.getElementById("name");
  const phoneInput = document.getElementById("phone");
  const addressInput = document.getElementById("address");
  const confirmBtn = document.getElementById("confirmOrderBtn");
  if (!nameInput || !phoneInput || !addressInput) return;

  const name = nameInput.value.trim();
  const phone = phoneInput.value.trim().replace(/\D/g, "");
  const address = addressInput.value.trim();

  if (cart.length === 0) { alert("Votre panier est vide."); return; }
  if (name.length < 2) {
    alert("Veuillez entrer votre nom complet."); nameInput.focus(); return;
  }
  if (!/^(01|05|07)\d{8}$/.test(phone)) {
    alert("Veuillez entrer un numéro de téléphone ivoirien valide de 10 chiffres.");
    phoneInput.focus(); return;
  }
  if (address.length < 3) {
    alert("Veuillez entrer votre adresse de livraison.");
    addressInput.focus(); return;
  }

  if (typeof emailjs === "undefined" || typeof emailjs.send !== "function") {
    alert("Le service de confirmation est momentanément indisponible. Votre panier est conservé.");
    return;
  }

  // Toujours recalculer avant d'envoyer.
  const orderTotal = cart.reduce((sum, item) =>
    sum + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);
  const orderedItems = cart.map(item => ({ ...item }));
  const orderDetails = orderedItems.map(item => {
    const variant = item.format || item.size;
    const label = variant && !String(item.name).includes(String(variant))
      ? item.name + " — " + variant : item.name;
    return `${label} x${item.quantity} = ${(
      (Number(item.price) || 0) * (Number(item.quantity) || 0)
    ).toLocaleString("fr-FR")} FCFA`;
  }).join("\n");

  const orderId = "EDC-" + Date.now();
  const templateParams = {
    to_email: "sarahajamii@icloud.com",
    customer_name: name,
    customer_phone: phone,
    customer_address: address,
    order_details: orderDetails,
    order_total: orderTotal.toLocaleString("fr-FR") + " FCFA",
    delivery_note: "Livraison à partir de 2 000 FCFA selon la commune. Paiement à la livraison.",
    order_id: orderId
  };

  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.textContent = "Confirmation en cours...";
  }

  emailjs.send("service_buy8fox", "template_97nbk68", templateParams)
    .then(function () {
      if (typeof gtag === "function") {
        gtag("event", "purchase", {
          transaction_id: orderId,
          value: orderTotal,
          currency: "XOF",
          items: orderedItems.map(item => ({
            item_name: item.name,
            price: Number(item.price) || 0,
            quantity: Number(item.quantity) || 0
          }))
        });
      }
      alert("Commande confirmée !\n\nMerci pour votre commande Éclat de Coco Official. Notre équipe vous contactera pour organiser la livraison.");
      localStorage.removeItem("cart");
      cart = [];
      nameInput.value = "";
      phoneInput.value = "";
      addressInput.value = "";
      renderCart();
      closeDrawers();
    })
    .catch(function (error) {
      console.error("Erreur EmailJS complète :", error);
      alert("Votre commande n'a pas pu être envoyée. Votre panier a été conservé. Veuillez réessayer ou nous contacter.");
    })
    .finally(function () {
      if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Confirmer ma commande";
      }
    });
}

// Rendre disponibles les fonctions utilisées par onclick dans shop.html.
window.openMenu = openMenu;
window.openCart = openCart;
window.closeDrawers = closeDrawers;
window.filterProducts = filterProducts;
window.changeQty = changeQty;
window.addProductFromCard = addProductFromCard;
window.removeItem = removeItem;

// Une seule initialisation du panier et du bouton de commande.
document.addEventListener("DOMContentLoaded", function () {
  normalizeOldCart();
  renderCart();

  const activeCategory = document.querySelector(".menu-list button.active");
  if (document.querySelector(".product-card.product")) {
    filterProducts("savons", activeCategory);
  }

  const confirmBtn = document.getElementById("confirmOrderBtn");
  if (confirmBtn) confirmBtn.addEventListener("click", confirmOrder);

  // Fonctionne aussi si l'attribut onclick a été retiré par erreur.
  const cartButton = document.querySelector(".cart-icon-btn");
  if (cartButton && !cartButton.hasAttribute("onclick")) {
    cartButton.addEventListener("click", openCart);
  }
});
