const featuredContainer = document.querySelector("#featured-cars");
const inventoryContainer = document.querySelector("#all-cars");
const searchInput = document.querySelector("#search-input");
const makeFilter = document.querySelector("#make-filter");
const typeFilter = document.querySelector("#type-filter");
const sortFilter = document.querySelector("#sort-filter");
const resultsCount = document.querySelector("#results-count");
const emptyState = document.querySelector("#empty-state");
const filterForm = document.querySelector("#filter-form");
const dialog = document.querySelector("#car-dialog");
const dialogContent = document.querySelector("#dialog-content");
const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
let cars = [];
let activeCarId = null;
let inventoryUnavailable = false;
let contactSettings = null;

const t = (...args) => window.publicLocale.t(...args);
const formatPrice = (price) => `AED ${new Intl.NumberFormat(window.publicLocale.localeTag).format(price)}`;
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

function localizedBody(value) {
  const keys = { SUV: "body-suv", Coupe: "body-coupe", Sedan: "body-sedan", Convertible: "body-convertible" };
  return keys[value] ? t(keys[value]) : value;
}

function localizedFuel(value) {
  const keys = { petrol: "fuel-petrol", gasoline: "fuel-petrol", diesel: "fuel-diesel", hybrid: "fuel-hybrid", electric: "fuel-electric" };
  return keys[String(value).toLowerCase()] ? t(keys[String(value).toLowerCase()]) : value;
}

function localizedLabel(value) {
  const keys = {
    featured: "label-featured", popular: "label-popular", performance: "label-performance",
    "grand touring": "label-grand-touring", "italian icon": "label-italian-icon",
    "luxury suv": "label-luxury-suv", "open top": "label-open-top",
    "first class": "label-first-class", "v10 performance": "label-v10-performance",
    "family luxury": "label-family-luxury"
  };
  const key = keys[String(value).toLowerCase()];
  return key ? t(key) : value;
}

function renderContactSettings() {
  const container = document.querySelector("#public-contact-details");
  if (!container) return;
  const items = contactSettings ? [
    { key: "contact-phone-one", value: contactSettings.phone1, href: `tel:${(contactSettings.phone1 || "").replace(/[^\d+]/g, "")}` },
    { key: "contact-phone-two", value: contactSettings.phone2, href: `tel:${(contactSettings.phone2 || "").replace(/[^\d+]/g, "")}` },
    { key: "contact-gmail", value: contactSettings.gmail, href: `mailto:${contactSettings.gmail || ""}` },
    { key: "contact-instagram", value: contactSettings.instagramUrl, href: contactSettings.instagramUrl, external: true },
    { key: "contact-facebook", value: contactSettings.facebookUrl, href: contactSettings.facebookUrl, external: true }
  ].filter((item) => item.value) : [];
  container.innerHTML = items.map((item) => `
    <a class="public-contact-link" href="${escapeHTML(item.href)}"${item.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>
      <span>${escapeHTML(t(item.key))}</span><strong>${escapeHTML(item.value)}</strong>
    </a>`).join("");
  container.hidden = items.length === 0;
}

async function loadContactSettings() {
  try {
    const response = await fetch("/api/contact", { cache: "no-store" });
    if (!response.ok) throw new Error(`Contact settings request failed (${response.status}).`);
    contactSettings = await response.json();
    renderContactSettings();
  } catch (error) {
    console.error("Could not load dealership contact settings:", error);
  }
}

function carCard(car, index) {
  const title = `${car.make} ${car.model}`;
  const message = encodeURIComponent(t("whatsapp-car-inquiry", { year: car.year, car: title }));
  const imageAlt = `${car.year} ${title}${car.color ? ` in ${car.color}` : ""}`;
  return `
    <article class="car-card" style="animation-delay:${Math.min(index, 8) * 55}ms">
      <div class="car-image-wrap">
        <img class="car-image" src="${escapeHTML(car.image)}" alt="${escapeHTML(imageAlt)}" loading="lazy">
        ${car.label ? `<span class="car-label">${escapeHTML(localizedLabel(car.label))}</span>` : ""}
        <span class="car-year">${car.year}</span>
      </div>
      <div class="car-card-body">
        <p class="car-make">${escapeHTML(car.make)}</p>
        <div class="car-title-row"><h3 class="car-title">${escapeHTML(car.model)}</h3><span class="car-price">${formatPrice(car.price)}</span></div>
        <div class="car-specs">
          <span><i class="spec-dot"></i>${new Intl.NumberFormat(window.publicLocale.localeTag).format(car.mileage)} ${escapeHTML(t("unit-km"))}</span>
          <span><i class="spec-dot"></i>${escapeHTML(localizedBody(car.body))}</span>
          <span><i class="spec-dot"></i>${escapeHTML(localizedFuel(car.fuel))}</span>
        </div>
        <div class="car-actions">
          <button class="detail-link" type="button" data-car-id="${escapeHTML(car.id)}">${escapeHTML(t("discover-car"))} <span aria-hidden="true">→</span></button>
          <a class="inquire-link" href="https://wa.me/?text=${message}" target="_blank" rel="noopener noreferrer">${escapeHTML(t("enquire"))} <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </article>`;
}

function renderFeatured() {
  const featuredCars = cars.filter((car) => car.featured).slice(0, 3);
  featuredContainer.innerHTML = featuredCars.map(carCard).join("");
  featuredContainer.closest(".collection-section").hidden = featuredCars.length === 0;
}

function populateMakes() {
  const selected = makeFilter.value;
  makeFilter.replaceChildren(new Option(t("all-makes"), ""));
  [...new Set(cars.map((car) => car.make))].sort().forEach((make) => {
    makeFilter.add(new Option(make, make));
  });
  if ([...makeFilter.options].some((option) => option.value === selected)) makeFilter.value = selected;
}

function getFilteredCars() {
  const term = searchInput.value.trim().toLocaleLowerCase();
  const selectedMake = makeFilter.value;
  const selectedType = typeFilter.value;
  const sortBy = sortFilter.value;
  const filtered = cars.filter((car) => {
    const searchable = `${car.make} ${car.model} ${car.body} ${car.year}`.toLocaleLowerCase();
    return (!term || searchable.includes(term))
      && (!selectedMake || car.make === selectedMake)
      && (!selectedType || car.body === selectedType);
  });
  if (sortBy === "price-low") filtered.sort((a, b) => a.price - b.price);
  if (sortBy === "price-high") filtered.sort((a, b) => b.price - a.price);
  if (sortBy === "year-new") filtered.sort((a, b) => b.year - a.year || a.price - b.price);
  if (sortBy === "featured") filtered.sort((a, b) => Number(b.featured) - Number(a.featured));
  return filtered;
}

function renderInventory() {
  const visibleCars = getFilteredCars();
  inventoryContainer.innerHTML = visibleCars.map(carCard).join("");
  resultsCount.textContent = visibleCars.length === 1
    ? t("car-count")
    : t("cars-count", { count: new Intl.NumberFormat(window.publicLocale.localeTag).format(visibleCars.length) });
  emptyState.hidden = visibleCars.length !== 0;
  inventoryContainer.hidden = visibleCars.length === 0;
}

function showCarDetails(carId) {
  const car = cars.find((item) => item.id === carId);
  if (!car) return;
  activeCarId = carId;
  const title = `${car.year} ${car.make} ${car.model}`;
  const message = encodeURIComponent(t("whatsapp-car-inquiry", { year: car.year, car: `${car.make} ${car.model}` }));
  const horsepower = car.horsepower ? `<span><strong>${escapeHTML(t("car-horsepower"))}</strong>${car.horsepower} hp</span>` : "";
  const gallery = (car.images || []).slice(1).map((image, index) => `
    <button class="dialog-thumbnail" type="button" data-image-url="${escapeHTML(image)}" aria-label="${escapeHTML(t("view-photo", { count: index + 2 }))}" aria-pressed="false">
      <img src="${escapeHTML(image)}" alt="">
    </button>`).join("");
  dialogContent.innerHTML = `
    <img class="dialog-image" src="${escapeHTML(car.image)}" alt="${escapeHTML(`${title}${car.color ? ` in ${car.color}` : ""}`)}">
    ${gallery ? `<div class="dialog-gallery" aria-label="${escapeHTML(t("more-car-photos"))}">${gallery}</div>` : ""}
    <div class="dialog-details">
      <p class="car-make">${escapeHTML(localizedLabel(car.label || "") || localizedBody(car.body))}${car.color ? ` · ${escapeHTML(car.color)}` : ""}</p>
      <h2 id="dialog-title">${escapeHTML(title)}</h2>
      <p class="dialog-price">${formatPrice(car.price)}</p>
      <div class="dialog-specs">
        <span><strong>${escapeHTML(t("car-mileage"))}</strong>${new Intl.NumberFormat(window.publicLocale.localeTag).format(car.mileage)} ${escapeHTML(t("unit-km"))}</span>
        <span><strong>${escapeHTML(t("car-body"))}</strong>${escapeHTML(localizedBody(car.body))}</span>
        <span><strong>${escapeHTML(t("car-engine"))}</strong>${escapeHTML(car.engine || t("contact-car"))}</span>
        ${horsepower}
        <span><strong>${escapeHTML(t("car-transmission"))}</strong>${escapeHTML(car.transmission)}</span>
        <span><strong>${escapeHTML(t("car-fuel"))}</strong>${escapeHTML(localizedFuel(car.fuel))}</span>
        ${car.color ? `<span><strong>${escapeHTML(t("car-color"))}</strong>${escapeHTML(car.color)}</span>` : ""}
      </div>
      ${car.description ? `<p class="dialog-description">${escapeHTML(car.description)}</p>` : ""}
      <a class="button button-gold" href="https://wa.me/?text=${message}" target="_blank" rel="noopener noreferrer">${escapeHTML(t("enquire-car"))} <span aria-hidden="true">↗</span></a>
    </div>`;
  if (!dialog.open) dialog.showModal();
}

async function loadInventory() {
  try {
    const response = await fetch("/api/cars", { cache: "no-store" });
    if (!response.ok) throw new Error(t("inventory-unavailable"));
    cars = await response.json();
    if (!Array.isArray(cars)) throw new Error("Inventory response was invalid.");
    inventoryUnavailable = false;
    populateMakes();
    renderFeatured();
    renderInventory();
    if (dialog.open && activeCarId) {
      if (cars.some((car) => car.id === activeCarId)) showCarDetails(activeCarId);
      else dialog.close();
    }
  } catch (error) {
    inventoryUnavailable = true;
    featuredContainer.closest(".collection-section").hidden = true;
    inventoryContainer.hidden = true;
    emptyState.hidden = false;
    emptyState.textContent = error.message || t("inventory-unavailable");
    resultsCount.textContent = "";
  }
}

loadInventory();
loadContactSettings();
document.querySelector("#current-year").textContent = new Date().getFullYear();
function refreshPublicData() {
  if (document.visibilityState !== "visible") return;
  loadInventory();
  loadContactSettings();
}
window.addEventListener("focus", refreshPublicData);
document.addEventListener("visibilitychange", refreshPublicData);
window.setInterval(refreshPublicData, 30000);
window.addEventListener("public-locale-change", () => {
  if (inventoryUnavailable) emptyState.textContent = t("inventory-unavailable");
  populateMakes();
  renderFeatured();
  renderInventory();
  if (dialog.open && activeCarId) showCarDetails(activeCarId);
  renderContactSettings();
});

searchInput.addEventListener("input", renderInventory);
makeFilter.addEventListener("change", renderInventory);
typeFilter.addEventListener("change", renderInventory);
sortFilter.addEventListener("change", renderInventory);
filterForm.addEventListener("reset", () => requestAnimationFrame(renderInventory));
document.addEventListener("click", (event) => {
  const detailButton = event.target.closest("[data-car-id]");
  if (detailButton) showCarDetails(detailButton.dataset.carId);
});
dialogContent.addEventListener("click", (event) => {
  const thumbnail = event.target.closest(".dialog-thumbnail");
  if (!thumbnail) return;
  const mainImage = dialogContent.querySelector(".dialog-image");
  const activeThumbnail = dialogContent.querySelector(".dialog-thumbnail[aria-pressed='true']");
  if (activeThumbnail) activeThumbnail.setAttribute("aria-pressed", "false");
  thumbnail.setAttribute("aria-pressed", "true");
  mainImage.src = thumbnail.dataset.imageUrl;
});
document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", t(isExpanded ? "open-navigation" : "close-navigation"));
  primaryNav.classList.toggle("is-open", !isExpanded);
});
primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", t("open-navigation"));
    primaryNav.classList.remove("is-open");
  }
});
