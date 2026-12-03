import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// ==========================================
// CONFIGURACIÓN DE SUPABASE
// ==========================================

const SUPABASE_URL = "https://rlkkazlysgfnnoxvmlfn.supabase.co";
const SUPABASE_KEY = "sb_publishable_dHDR3IVVlwtKMkRpD174sg_MK_f0sy3";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/* =========================================================
   ESTADO
========================================================= */

let products = [];
let services = [];
let selectedService = null;
let cart = JSON.parse(localStorage.getItem("hq_cart") || "[]");

/* =========================================================
   ELEMENTOS
========================================================= */

const grid = document.getElementById("productGrid");
const count = document.getElementById("cartCount");
const cartPanel = document.getElementById("cartPanel");
const overlay = document.getElementById("overlay");

/* =========================================================
   UTILIDADES
========================================================= */

function money(n) {
  return `S/ ${Number(n).toFixed(2)}`;
}

function toast(message) {
  const oldToast = document.querySelector(".hq-toast");
  if (oldToast) oldToast.remove();

  const notification = document.createElement("div");
  notification.className = "hq-toast";
  notification.textContent = message;

  Object.assign(notification.style, {
    position: "fixed",
    top: "90px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "999999",
    width: "auto",
    maxWidth: "280px",
    padding: "8px 14px",
    background: "#07111f",
    color: "#ffffff",
    border: "1px solid rgba(0,229,255,.55)",
    borderRadius: "8px",
    boxShadow: "0 6px 20px rgba(0,0,0,.35)",
    fontFamily: "Inter, sans-serif",
    fontSize: "12px",
    fontWeight: "600",
    lineHeight: "1.3",
    textAlign: "center",
    whiteSpace: "normal",
    pointerEvents: "none",
    boxSizing: "border-box",
  });

  document.body.appendChild(notification);
  setTimeout(() => notification.remove(), 3000);
}

function getProductPrice(product) {
  if (
    product.promotion &&
    product.promotionPrice !== null &&
    product.promotionPrice > 0
  ) {
    return product.promotionPrice;
  }
  return product.price;
}

function renderImageOrIcon(imgVal, nameVal) {
  if (imgVal && (imgVal.startsWith("http://") || imgVal.startsWith("https://"))) {
    return `<img src="${imgVal}" alt="${nameVal}" style="width:100%; height:100%; object-fit:contain; border-radius:8px;">`;
  }
  return imgVal || "📦";
}

/* =========================================================
   PRODUCTOS (SUPABASE)
========================================================= */

async function loadProducts() {
  const { data, error } = await supabase
    .from("productos")
    .select("*")
    .eq("activo", true)
    .order("id", { ascending: false });

  if (error) {
    console.error("Error cargando productos:", error);
    if (grid) {
      grid.innerHTML = `
        <div class="empty-products">
          <h3>No se pudieron cargar los productos</h3>
          <p>Verifica la conexión con Supabase.</p>
        </div>
      `;
    }
    return;
  }

  products = (data || []).map((product) => ({
    id: product.id,
    name: product.nombre,
    description: product.descripcion || "",
    category: product.categoria || "",
    subcategory: product.subcategoria || "",
    brand: product.marca || "",
    price: Number(product.precio),
    promotion: product.promocion === true,
    promotionPrice:
      product.precio_promocion !== null
        ? Number(product.precio_promocion)
        : null,
    stock: Number(product.stock),
    icon: product.imagen || "📦",
  }));

  renderProducts();
  renderCart();
  renderCatalogNav();
  await syncBrandsFromSupabase();
}


function classifyProduct(p) {
  const text = [
    p.name,
    p.category,
    p.description,
    p.subcategory,
    p.subcategoria
  ].filter(Boolean).join(" ").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();


  // Laptops y computadoras portátiles
  if (/\blaptop\b|\blaptops\b|\bnotebook\b|\bportatil\b|\bchromebook\b/.test(text)) {
    return "Laptops";
  }

  // Mouses
  if (/\bmouse\b|\bmouses\b|\braton\b|\bratones\b/.test(text)) {
    return "Mouses";
  }

  // Teclados
  if (/\bteclado\b|\bteclados\b/.test(text)) {
    return "Teclados";
  }

  // Micrófonos
  if (/\bmicrofono\b|\bmicrofonos\b|\bmicrophone\b/.test(text)) {
    return "Micrófonos";
  }

  // Parlantes
  if (/\bparlante\b|\bparlantes\b|\baltavoz\b|\baltavoces\b|\bspeaker\b/.test(text)) {
    return "Parlantes";
  }

  // Routers y redes
  if (/\brouter\b|\brouters\b|\brepetidor\b|\brepetidores\b|\baccess point\b/.test(text)) {
    return "Routers";
  }

  // Audífonos
  if (/\baudifono\b|\baudifonos\b|\bheadset\b|\bheadsets\b|\bauricular\b|\bauriculares\b|\bdiadema\b/.test(text)) {
    return "Audífonos";
  }

  // Otros periféricos
  if (/\bmonitor\b|\bimpresora\b|\bwebcam\b|\bcamara web\b|\bscanner\b|\blector de codigo\b/.test(text)) {
    return "Periféricos";
  }

  // Componentes y almacenamiento
  if (/\busb\b|\bmemoria ram\b|\bram\b|\bdisco\b|\bssd\b|\bhdd\b|\bnvme\b|\bflash\b|\bpendrive\b|\bprocesador\b|\bcpu\b|\bplaca madre\b|\bmotherboard\b|\btarjeta grafica\b|\bgpu\b|\bfuente de poder\b|\bventilador\b|\bcooler\b|\bcase\b|\bchasis\b|\bcomponente\b|\bmemoria micro sd\b|\bmicrosd\b/.test(text)) {
    return "Memorias";
  }

  // Mandos y controles
  if (/\bjoystick\b|\bgamepad\b|\bmando\b|\bmandos\b|\bcontrol(?:ador)?\b/.test(text)) {
    return "Mandos";
  }

  // Conservar la categoría original si no coincide con ninguna regla
  return p.category || "Otros";

  

  // Si no coincide con una palabra conocida, conservar la categoría original
  const original = String(p.category || "").toLowerCase();

  if (original.includes("laptop")) return "Laptops";
  if (original.includes("accesorio")) return "Accesorios";
  if (original.includes("perifer")) return "Periféricos";
  if (original.includes("componente")) return "Componentes";

  return p.category || "Componentes";
}

let activeProductCategory = "Todos";
let showAllCatalogProducts = false;

function renderProducts(list = products) {
  if (!grid) return;

  const normalizedProducts = list.map((p) => ({
    ...p,
    displayCategory: classifyProduct(p)
  }));

  // Acepta los nombres de campos en inglés y español
const promotedProducts = showAllCatalogProducts
  ? normalizedProducts
  : normalizedProducts.filter((p) => {
      const promotion = p.promotion ?? p.promocion;
      const promotionPrice = Number(
        p.promotionPrice ?? p.precio_promocion ?? 0
      );

      return (
        (promotion === true ||
          promotion === 1 ||
          String(promotion).toLowerCase() === "true" ||
          String(promotion) === "1") &&
        promotionPrice > 0
      );
    });
  const visibleProducts =
    activeProductCategory === "Todos"
      ? promotedProducts
      : promotedProducts.filter(
          (p) => p.displayCategory === activeProductCategory
        );

  if (!visibleProducts.length) {
    grid.innerHTML = `
      <div class="empty-products">
        <h3>No hay productos en promoción en esta categoría</h3>
        <p>Prueba con otra categoría o revisa las promociones de tus productos.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = visibleProducts.map((p) => {
    const price = Number(p.price ?? p.precio ?? 0);
    const promotionPrice = Number(
      p.promotionPrice ?? p.precio_promocion ?? 0
    );


const hasPromotion =
  (p.promotion === true ||
   p.promotion === 1 ||
   String(p.promotion).toLowerCase() === "true" ||
   String(p.promotion) === "1") &&
  Number(promotionPrice) > 0;

const priceHTML = hasPromotion
  ? `
    <div class="price">
      <span style="text-decoration:line-through;opacity:.55;font-size:.8em;margin-right:6px;">
        ${money(price)}
      </span>
      <strong>${money(promotionPrice)}</strong>
    </div>
  `
  : `
    <div class="price">
      <strong>${money(price)}</strong>
    </div>
  `;


    return `
      <article class="product-card" onclick="window.location.href='producto.html?id=${encodeURIComponent(p.id)}'" style="cursor:pointer;">
        <div class="product-img" style="display:flex;align-items:center;justify-content:center;">
          ${renderImageOrIcon(p.icon, p.name)}
        </div>
        <div class="product-info">
          <small>${p.displayCategory.toUpperCase()}</small>
          <h3>${p.name}</h3>
          ${p.description ? `<p class="product-description">${p.description}</p>` : ""}
          ${priceHTML}
          ${
            p.stock > 0
              ? `<button class="btn primary" onclick="addToCart(${p.id})">Agregar al carrito</button>`
              : `<button class="btn primary" disabled style="opacity:.5;cursor:not-allowed;">Agotado</button>`
          }
        </div>
      </article>
    `;
  }).join("");
}



function filterPromotionProducts(category = "Todos") {
    const normalize = value =>
        String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();

    const promotedProducts = products.filter(product =>
        product.promotion === true &&
        Number(product.promotionPrice) > 0
    );

    
const filtered = promotedProducts
    .map(product => ({
        ...product,
        category: classifyProduct(product)
    }))
    .filter(product =>
        category === "Todos" ||
        normalize(product.category) === normalize(category)
    );


    


const categoryButtons = document.querySelectorAll(
  ".category-row .category[data-category]"
);

const normalizeCategory = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();


document.querySelectorAll(
  ".category-row .category[data-category]"
).forEach((button) => {
  button.addEventListener("click", () => {
    activeProductCategory = button.dataset.category;

    document.querySelectorAll(
      ".category-row .category[data-category]"
    ).forEach((btn) => {
      btn.classList.toggle("active", btn === button);
    });

    renderProducts(products);
  });
});


    renderProducts(filtered);
}


/* =========================================================
   CARRITO
========================================================= */

function addToCart(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;

  const item = cart.find((x) => x.id === id);
  const currentQuantity = item ? item.qty : 0;

  if (currentQuantity >= product.stock) {
    toast(`Solo hay ${product.stock} unidades disponibles`);
    return;
  }

  if (item) {
    item.qty++;
  } else {
    cart.push({ id: id, qty: 1 });
  }

  saveCart();
  openCart();
  toast("Producto agregado al carrito");
}
window.addToCart = addToCart;

function saveCart() {
  localStorage.setItem("hq_cart", JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const box = document.getElementById("cartItems");
  const empty = document.getElementById("cartEmpty");

  if (products.length) {
    cart = cart.filter((item) => products.some((p) => p.id === item.id));
  }

  if (count) count.textContent = cart.reduce((a, x) => a + x.qty, 0);

  if (!cart.length) {
    if (box) box.innerHTML = "";
    if (empty) empty.style.display = "block";
    const totalEl = document.getElementById("cartTotal");
    if (totalEl) totalEl.textContent = money(0);
    return;
  }

  if (empty) empty.style.display = "none";

  let total = 0;

  if (box) {
    box.innerHTML = cart
      .map((x) => {
        const p = products.find((product) => product.id === x.id);
        if (!p) return "";

        const price = getProductPrice(p);
        total += price * x.qty;

        return `
          <div class="cart-item">
            <div class="thumb" style="width:40px; height:40px; display:flex; align-items:center; justify-content:center;">
              ${renderImageOrIcon(p.icon, p.name)}
            </div>
            <div>
              <strong>${p.name}</strong>
              <small>${money(price)} c/u</small>
              <div class="qty">
                <button onclick="changeQty(${p.id},-1)">−</button>
                <span>${x.qty}</span>
                <button onclick="changeQty(${p.id},1)">+</button>
              </div>
            </div>
            <button class="remove" onclick="removeItem(${p.id})">✕</button>
          </div>
        `;
      })
      .join("");
  }

  const totalEl = document.getElementById("cartTotal");
  if (totalEl) totalEl.textContent = money(total);
}

function changeQty(id, n) {
  const item = cart.find((i) => i.id === id);
  const product = products.find((p) => p.id === id);
  if (!item || !product) return;

  if (n > 0 && item.qty >= product.stock) {
    toast(`Solo hay ${product.stock} unidades disponibles`);
    return;
  }

  item.qty += n;

  if (item.qty <= 0) {
    cart = cart.filter((i) => i.id !== id);
  }

  saveCart();
}
window.changeQty = changeQty;

function removeItem(id) {
  cart = cart.filter((i) => i.id !== id);
  saveCart();
}
window.removeItem = removeItem;

function openCart() {
  if (cartPanel) cartPanel.classList.add("open");
  if (overlay) overlay.classList.add("open");
}

function closeCart() {
  if (cartPanel) cartPanel.classList.remove("open");
  if (overlay) overlay.classList.remove("open");
}

const cartBtn = document.getElementById("cartBtn");
const closeCartBtn = document.getElementById("closeCart");
if (cartBtn) cartBtn.onclick = openCart;
if (closeCartBtn) closeCartBtn.onclick = closeCart;
if (overlay) overlay.onclick = closeCart;

/* =========================================================
   CATEGORÍAS
========================================================= */

document.querySelectorAll(".category").forEach((btn) => {
  btn.onclick = () => {
    document
      .querySelectorAll(".category")
      .forEach((b) => b.classList.remove("active"));

    btn.classList.add("active");

    showAllCatalogProducts = false;

    const category = btn.dataset.category;

    renderProducts(
      category === "Todos"
        ? products
        : products.filter(
            (p) => classifyProduct(p) === category
          )
    );
  };
});

const allProductsBtn = document.getElementById("allProductsBtn");
if (allProductsBtn) {
  allProductsBtn.onclick = () => {
    const todosBtn = document.querySelector('[data-category="Todos"]');
    if (todosBtn) todosBtn.click();
  };
}

/* =========================================================
   MENÚ Y NAVEGACIÓN
========================================================= */

const menuBtn = document.getElementById("menuBtn");
if (menuBtn) {
  menuBtn.onclick = () => {
    document.getElementById("nav")?.classList.toggle("open");
  };
}

document.querySelectorAll(".nav a").forEach((a) => {
  a.onclick = () => {
    document.getElementById("nav")?.classList.remove("open");
  };
});

/* =========================================================
   BÚSQUEDA
========================================================= */

const searchModal = document.getElementById("searchModal");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const closeSearchBtn = document.getElementById("closeSearch");

if (searchBtn) {
  searchBtn.onclick = () => {
    if (searchModal) searchModal.classList.add("open");
    if (searchInput) searchInput.focus();
  };
}

if (closeSearchBtn) {
  closeSearchBtn.onclick = () => {
    if (searchModal) searchModal.classList.remove("open");
  };
}

if (searchInput) {
  searchInput.oninput = () => {
    const q = searchInput.value.toLowerCase().trim();
    renderProducts(
      products.filter((p) =>
        (p.name + " " + p.category + " " + p.description + " " + p.brand)
          .toLowerCase()
          .includes(q)
      )
    );
  };
}

/* =========================================================
   CHECKOUT
========================================================= */

const checkoutModal = document.getElementById("checkoutModal");
const checkoutForm = document.getElementById("checkoutForm");
const closeCheckoutButton = document.getElementById("closeCheckout");
const cancelCheckoutButton = document.getElementById("cancelCheckout");

function renderCheckout() {
  const checkoutItems = document.getElementById("checkoutItems");
  const checkoutTotal = document.getElementById("checkoutTotal");

  if (!checkoutItems || !checkoutTotal) return;

  let total = 0;

  checkoutItems.innerHTML = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.id);
      if (!product) return "";

      const price = getProductPrice(product);
      const subtotal = price * item.qty;
      total += subtotal;

      return `
        <div class="checkout-item">
          <div class="checkout-item-icon" style="width:30px; height:30px; display:flex; align-items:center; justify-content:center;">
            ${renderImageOrIcon(product.icon, product.name)}
          </div>
          <div class="checkout-item-info">
            <strong>${product.name}</strong>
            <small>${item.qty} × ${money(price)}</small>
          </div>
          <div class="checkout-item-price">${money(subtotal)}</div>
        </div>
      `;
    })
    .join("");

  checkoutTotal.textContent = money(total);
}

function openCheckout() {
  if (!cart.length) {
    toast("Agrega productos antes de continuar");
    return;
  }

  renderCheckout();
  closeCart();
  if (checkoutModal) checkoutModal.classList.add("open");
}

function closeCheckout() {
  if (checkoutModal) checkoutModal.classList.remove("open");
}

const checkoutBtn = document.getElementById("checkoutBtn");
if (checkoutBtn) checkoutBtn.onclick = openCheckout;
if (closeCheckoutButton) closeCheckoutButton.onclick = closeCheckout;
if (cancelCheckoutButton) cancelCheckoutButton.onclick = closeCheckout;

if (checkoutModal) {
  checkoutModal.onclick = (event) => {
    if (event.target === checkoutModal) closeCheckout();
  };
}

/* =========================================================
   CONFIRMAR PEDIDO
========================================================= */

if (checkoutForm) {
  checkoutForm.onsubmit = async (event) => {
    event.preventDefault();

    if (!cart.length) {
      toast("El carrito está vacío");
      closeCheckout();
      return;
    }

    const customerName = document.getElementById("customerName").value.trim();
    const customerPhone = document.getElementById("customerPhone").value.trim();
    const customerEmail = document.getElementById("customerEmail").value.trim();
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;

    if (!customerName || !customerPhone || !paymentMethod) {
      toast("Completa los datos obligatorios");
      return;
    }

    let total = 0;
    const orderDetails = [];

    for (const item of cart) {
      const product = products.find((p) => p.id === item.id);
      if (!product) continue;

      const price = getProductPrice(product);
      const subtotal = price * item.qty;
      total += subtotal;

      orderDetails.push({
        producto_id: product.id,
        nombre_producto: product.name,
        precio: price,
        cantidad: item.qty,
        subtotal: subtotal,
      });
    }

    if (!orderDetails.length) {
      toast("No hay productos válidos en el pedido");
      return;
    }

    const codigo = "HQ-" + Date.now().toString().slice(-8);
    const submitButton = checkoutForm.querySelector('button[type="submit"]');
    const originalText = submitButton ? submitButton.textContent : "Confirmar";

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Registrando pedido...";
    }

    try {
      const { data, error } = await supabase.rpc("registrar_pedido", {
        p_codigo: codigo,
        p_cliente_nombre: customerName,
        p_cliente_telefono: customerPhone,
        p_cliente_email: customerEmail || null,
        p_metodo_pago: paymentMethod,
        p_total: total,
        p_detalles: orderDetails,
      });

      if (error) {
        console.error("ERROR SUPABASE:", error);
        toast("No se pudo registrar el pedido");
        return;
      }

      localStorage.removeItem("hq_cart");
      cart = [];
      renderCart();
      checkoutForm.reset();
      closeCheckout();

      toast(`Pedido ${codigo} registrado correctamente`);
      loadProducts();
    } catch (error) {
      console.error("ERROR GENERAL:", error);
      toast("Ocurrió un error al registrar el pedido");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    }
  };
}

/* =========================================================
   FORMULARIO DE CONTACTO - WHATSAPP
========================================================= */

const contactForm = document.getElementById("contactForm");

if (contactForm) {
  contactForm.onsubmit = (event) => {
    event.preventDefault();

    const nombre = document.getElementById("name").value.trim();
    const correo = document.getElementById("email").value.trim();
    const mensaje = document.getElementById("message").value.trim();

    if (!nombre || !correo || !mensaje) {
      toast("Completa todos los campos");
      return;
    }

    const numeroWhatsApp = "51916395044";

    const texto = `¡NUEVA CONSULTA - H&Q SOLUCIONES!

Nombre: ${nombre}
Correo: ${correo}

Consulta:
${mensaje}

Enviado desde la página web de H&Q Soluciones.`;

    const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(texto)}`;

    window.open(url, "_blank");

    contactForm.reset();

    toast("Abriendo WhatsApp...");
  };
}

/* =========================================================
   SERVICIOS (SUPABASE)
========================================================= */

async function loadServices() {
  const servicesGrid = document.getElementById("servicesGrid");
  if (!servicesGrid) return;

  const { data, error } = await supabase
    .from("servicios")
    .select("*")
    .eq("activo", true)
    .order("id", { ascending: false });

  if (error) {
    console.error("Error cargando servicios:", error);
    servicesGrid.innerHTML = `
      <div class="empty-products">
        <h3>No se pudieron cargar los servicios</h3>
        <p>Verifica la conexión con Supabase.</p>
      </div>
    `;
    return;
  }

  services = data || [];
  renderServices();
}

function renderServices() {
  const servicesGrid = document.getElementById("servicesGrid");
  if (!servicesGrid) return;

  if (!services.length) {
    servicesGrid.innerHTML = `
      <div class="empty-products">
        <h3>No hay servicios disponibles</h3>
        <p>Actualmente no tenemos servicios publicados.</p>
      </div>
    `;
    return;
  }

  servicesGrid.innerHTML = services
    .map((service) => {
      const hasPromotion =
        service.promocion &&
        service.precio_promocion !== null &&
        Number(service.precio_promocion) > 0;

      const currentPrice = hasPromotion
        ? Number(service.precio_promocion)
        : Number(service.precio);

      return `
        <article class="service-card">
          ${hasPromotion ? `<span class="service-promotion">🔥 PROMOCIÓN</span>` : ""}
          <div class="service-icon">${service.imagen || "🔧"}</div>
          <h3>${service.nombre}</h3>
          <p>${service.descripcion || ""}</p>
          <div class="service-price">
            ${
              hasPromotion
                ? `<span class="old-price">S/ ${Number(service.precio).toFixed(2)}</span>`
                : ""
            }
            <span class="current-price">S/ ${currentPrice.toFixed(2)}</span>
          </div>
          <button class="service-button" onclick="requestService(${service.id})">
            Solicitar servicio →
          </button>
        </article>
      `;
    })
    .join("");
}

/* =========================================================
   RESERVA DE SERVICIO
========================================================= */

const serviceModal = document.getElementById("serviceModal");
const closeServiceModal = document.getElementById("closeServiceModal");
const cancelService = document.getElementById("cancelService");
const serviceForm = document.getElementById("serviceForm");
const selectedServiceName = document.getElementById("selectedServiceName");

window.requestService = function (id) {
  const service = services.find((item) => item.id === Number(id));

  if (!service) {
    toast("No se encontró el servicio");
    return;
  }

  selectedService = service;

  if (selectedServiceName) {
    selectedServiceName.textContent = service.nombre;
  }

  if (serviceModal) {
    serviceModal.classList.add("active");
  }
};

function closeServiceModalWindow() {
  if (serviceModal) serviceModal.classList.remove("active");
  if (serviceForm) serviceForm.reset();
  selectedService = null;
}

if (closeServiceModal) {
  closeServiceModal.addEventListener("click", closeServiceModalWindow);
}

if (cancelService) {
  cancelService.addEventListener("click", closeServiceModalWindow);
}

if (serviceModal) {
  serviceModal.addEventListener("click", (event) => {
    if (event.target === serviceModal) closeServiceModalWindow();
  });
}

/* =========================================================
   GUARDAR RESERVA Y WHATSAPP
========================================================= */

if (serviceForm) {
  serviceForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!selectedService) {
      toast("Selecciona un servicio");
      return;
    }

    const customerName = document.getElementById("serviceCustomerName")?.value.trim();
    const customerPhone = document.getElementById("serviceCustomerPhone")?.value.trim();
    const equipment = document.getElementById("serviceEquipment")?.value.trim();
    const description = document.getElementById("serviceDescription")?.value.trim();
    const preferredDate = document.getElementById("serviceDate")?.value || null;
    const preferredTime = document.getElementById("serviceTime")?.value || null;

    if (!customerName || !customerPhone || !equipment) {
      toast("Completa nombre, teléfono y equipo");
      return;
    }

    const codigo = "RES-" + Date.now().toString().slice(-8);

    const submitButton = serviceForm.querySelector('button[type="submit"]');
    const originalText = submitButton ? submitButton.textContent : "Solicitar servicio";

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Guardando...";
    }

    try {
      const { error } = await supabase.from("reservas_servicio").insert({
        codigo: codigo,
        cliente_nombre: customerName,
        cliente_telefono: customerPhone,
        equipo: equipment,
        servicio: selectedService.nombre,
        descripcion: description || null,
        fecha_preferida: preferredDate,
        hora_preferida: preferredTime,
        estado: "pendiente",
      });

      if (error) {
        console.error("ERROR DE SUPABASE:", error);
        toast("No se pudo guardar la reserva");
        return;
      }

      const whatsappMessage = `🔧 *NUEVA RESERVA - H&Q SOLUCIONES*

📋 *Código:* ${codigo}
👤 *Cliente:* ${customerName}
📱 *Teléfono:* ${customerPhone}
💻 *Equipo:* ${equipment}
🛠️ *Servicio:* ${selectedService.nombre}
📝 *Descripción:* ${description || "No especificada"}
📅 *Fecha:* ${preferredDate || "No especificada"}
🕐 *Hora:* ${preferredTime || "No especificada"}
📌 *Estado:* Pendiente`;

      const whatsappURL = `https://wa.me/51916395044?text=${encodeURIComponent(whatsappMessage)}`;
      const whatsappWindow = window.open(whatsappURL, "_blank");
      if (!whatsappWindow) {
        window.location.href = whatsappURL;
      }

      closeServiceModalWindow();
      toast(`Reserva ${codigo} registrada correctamente`);
    } catch (error) {
      console.error("ERROR GENERAL:", error);
      toast("Ocurrió un error al guardar");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    }
  });
}

/* =========================================================
   CATEGORÍAS Y MARCAS (MENÚ HOVER + CARRUSEL 3D INTEGRADO CON SUPABASE)
========================================================= */

const CATALOG = [
  {
    id: "mouses", label: "Mouses", icon: "🖱️", keys: ["mouse"],
    subs: [
      { label: "Oficina", keys: ["oficina"] },
      { label: "Gamer", keys: ["gamer", "gaming"] },
      { label: "Inalámbricos", keys: ["inalambric", "wireless"] },
      { label: "Cableados", keys: ["cableado", "usb"] },
      { label: "Bluetooth", keys: ["bluetooth"] },
      { label: "Ergonómico", keys: ["ergonomic"] },
    ],
  },
  {
    id: "teclados", label: "Teclados", icon: "⌨️", keys: ["teclado"],
    subs: [
      { label: "Mecánicos", keys: ["mecanic"] },
      { label: "Gamer", keys: ["gamer", "gaming"] },
      { label: "Inalámbricos", keys: ["inalambric", "wireless"] },
      { label: "Bluetooth", keys: ["bluetooth"] },
      { label: "Oficina", keys: ["oficina"] },
      { label: "Combo", keys: ["combo", "kit"] },
    ],
  },
  {
    id: "audifonos", label: "Audífonos", icon: "🎧", keys: ["audifono", "headset", "auricular"],
    subs: [
      { label: "Gamer", keys: ["gamer", "gaming"] },
      { label: "Bluetooth", keys: ["bluetooth"] },
      { label: "Inalámbricos", keys: ["inalambric", "wireless"] },
      { label: "Con cable", keys: ["cable", "jack", "usb"] },
      { label: "Diadema", keys: ["diadema", "over ear"] },
      { label: "In-ear", keys: ["in-ear", "earbud", "intraural"] },
    ],
  },
  {
    id: "microfonos", label: "Micrófonos", icon: "🎙️", keys: ["microfono"],
    subs: [
      { label: "USB", keys: ["usb"] },
      { label: "Condensador", keys: ["condensador"] },
      { label: "Streaming", keys: ["streaming", "stream"] },
      { label: "Solapa", keys: ["solapa", "lavalier"] },
    ],
  },
  {
    id: "parlantes", label: "Parlantes", icon: "🔊", keys: ["parlante", "speaker", "altavoz"],
    subs: [
      { label: "Bluetooth", keys: ["bluetooth"] },
      { label: "Portátiles", keys: ["portatil"] },
      { label: "Gamer", keys: ["gamer", "gaming"] },
      { label: "Para PC", keys: ["pc", "escritorio"] },
    ],
  },
  {
    id: "memorias", label: "Memorias", icon: "💾", keys: ["memoria", "ram", "usb flash", "pendrive", "ssd", "micro sd"],
    subs: [
      { label: "RAM", keys: ["ram", "ddr"] },
      { label: "USB / Pendrive", keys: ["pendrive", "usb flash", "flash"] },
      { label: "Micro SD", keys: ["micro sd", "microsd"] },
      { label: "SSD", keys: ["ssd"] },
    ],
  },
  {
    id: "mandos", label: "Mandos", icon: "🎮", keys: ["mando", "gamepad", "joystick", "control"],
    subs: [
      { label: "PC", keys: ["pc"] },
      { label: "Inalámbricos", keys: ["inalambric", "wireless"] },
      { label: "Bluetooth", keys: ["bluetooth"] },
      { label: "Celular", keys: ["celular", "android", "ios"] },
    ],
  },
  {
    id: "routers", label: "Routers", icon: "📡", keys: ["router", "repetidor", "access point", "wifi"],
    subs: [
      { label: "WiFi 6", keys: ["wifi 6", "ax"] },
      { label: "Doble banda", keys: ["doble banda", "dual band"] },
      { label: "Repetidores", keys: ["repetidor", "extender"] },
      { label: "Adaptadores", keys: ["adaptador"] },
    ],
  },
];

const DEFAULT_BRANDS = [
  "Logitech", "Razer", "AULA", "Teros", "GravaStar", "JBL", "Kingston",
  "TP-Link", "Micronics", "Havit", "Genius", "HP", "Redragon", "Corsair",
  "Cooler Master", "Cougar", "Cyberpunk",
];

let brandsList = [];

// Consulta las marcas activas desde Supabase y las combina con la lista estática
// Consulta las marcas activas desde Supabase de forma estricta
async function syncBrandsFromSupabase() {
  try {
    const { data, error } = await supabase
      .from("marcas")
      .select("*")
      .eq("activo", true)
      .order("id", { ascending: true });

    // Si no hay error y hay datos en la tabla, USAMOS SOLO ESOS DATOS
    if (!error && data && data.length > 0) {
      brandsList = data.map((b) => ({
        nombre: b.nombre,
        imagen: b.logo_url || null,
      }));
    } else {
      // Solo si la tabla está 100% vacía mostramos las de defecto para que no se rompa el 3D
      brandsList = DEFAULT_BRANDS.map((b) => ({ nombre: b, imagen: null }));
    }
  } catch (err) {
    console.log("Usando lista base de marcas por error de conexión:", err);
    brandsList = DEFAULT_BRANDS.map((b) => ({ nombre: b, imagen: null }));
  }
  // 👉 AÑADE ESTA LÍNEA AQUÍ PARA VER QUÉ TIENE LA BASE DE DATOS
  console.log("MARCAS CARGADAS DESDE SUPABASE:", brandsList);
  init3DBrands();
}

/* ---------- Utilidades ---------- */

const norm = (s) =>
  String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const haystack = (p) =>
  norm(`${p.name} ${p.category} ${p.subcategory} ${p.brand}`);
const hasAny = (text, keys) => keys.some((k) => text.includes(norm(k)));

function showFiltered(list) {
  showAllCatalogProducts = true;
  activeProductCategory = "Todos";

  document
    .querySelectorAll(".category")
    .forEach((button) => button.classList.remove("active"));

  renderProducts(list);

  const prodSec = document.getElementById("productos");

  if (prodSec) {
    prodSec.scrollIntoView({ behavior: "smooth" });
  }
}

/* =========================================================
   MENÚ DE CATEGORÍAS (se abre al pasar el cursor)
========================================================= */

const catNav = document.getElementById("catNav");
const catRow = document.getElementById("catNavRow");
const catPanel = document.getElementById("catNavPanel");
let openCat = null;

function productsOfCategory(cat) {
  return products.filter((p) => hasAny(haystack(p), cat.keys));
}

function renderCatalogNav() {
  if (!catRow) return;

  catRow.innerHTML = CATALOG.map(
    (c) => `
      <button class="catnav-item ${openCat === c.id ? "active" : ""}"
              data-cat="${c.id}" type="button" aria-expanded="${openCat === c.id}">
        <span class="chev">▼</span>
        <span class="ico">${c.icon}</span>
        <span>${c.label}</span>
      </button>`
  ).join("");

  if (openCat) renderCatPanel(openCat);
}

function renderCatPanel(id) {
  const cat = CATALOG.find((c) => c.id === id);
  if (!cat) return;

  const inCat = productsOfCategory(cat);

  catPanel.innerHTML = `
    <div class="catnav-panel-head">
      <h3>${cat.label}</h3>
      <button class="catnav-all" data-all="${cat.id}" type="button">
        Ver todo <b>${inCat.length}</b>
      </button>
    </div>
    <div class="catnav-subs">
      ${cat.subs
        .map((s) => {
          const n = inCat.filter((p) => hasAny(haystack(p), s.keys)).length;
          return `<button class="catnav-sub" data-cat="${cat.id}" data-sub="${s.label}" type="button">
                    <span>${s.label}</span><b>${n}</b>
                  </button>`;
        })
        .join("")}
    </div>`;
  catPanel.hidden = false;
}

function setOpenCat(id) {
  openCat = id;
  if (catRow) {
    catRow
      .querySelectorAll(".catnav-item")
      .forEach((b) => {
        const on = b.dataset.cat === id;
        b.classList.toggle("active", on);
        b.setAttribute("aria-expanded", on);
      });
  }

  if (id) {
    renderCatPanel(id);
  } else if (catPanel) {
    catPanel.hidden = true;
  }
}

if (catNav) {
  const canHover = window.matchMedia("(hover: hover)").matches;

  if (canHover) {
    catRow?.addEventListener("mouseover", (e) => {
      const btn = e.target.closest(".catnav-item");
      if (btn && btn.dataset.cat !== openCat) setOpenCat(btn.dataset.cat);
    });
    catNav.addEventListener("mouseleave", () => setOpenCat(null));
  }

  catNav.addEventListener("click", (e) => {
    const item = e.target.closest(".catnav-item");
    const all = e.target.closest("[data-all]");
    const sub = e.target.closest(".catnav-sub");

    if (item) {
      setOpenCat(openCat === item.dataset.cat ? null : item.dataset.cat);
      return;
    }

    if (all) {
      const cat = CATALOG.find((c) => c.id === all.dataset.all);
      showFiltered(productsOfCategory(cat));
      setOpenCat(null);
      return;
    }

    if (sub) {
      const cat = CATALOG.find((c) => c.id === sub.dataset.cat);
      const s = cat.subs.find((x) => x.label === sub.dataset.sub);
      showFiltered(
        productsOfCategory(cat).filter((p) => hasAny(haystack(p), s.keys))
      );
      setOpenCat(null);
    }
  });
}

/* =========================================================
   CARRUSEL 3D DE MARCAS (SISTEMA PLANETARIO CORREGIDO)
========================================================= */

const brandStage = document.getElementById("brandsStage");
const brandOrbit = document.getElementById("brandsOrbit");
const brandNameEl = document.getElementById("brandName");

let brandIdx = 0;
let brandTimer = null;
let brandPaused = false;

function init3DBrands() {
  if (!brandStage || !brandOrbit || !brandsList.length) return;

  brandIdx = Math.floor(brandsList.length / 2);

  // Inyectamos estilos en línea absolutos para forzar a que la imagen se vea perfecta
  brandOrbit.innerHTML = brandsList
    .map((b, i) => {
      const name = b.nombre;
      const imgUrl = b.imagen;

      let innerContent = "";

      if (imgUrl && (imgUrl.startsWith("http://") || imgUrl.startsWith("https://"))) {
        innerContent = `
          <img src="${imgUrl}" alt="${name}" 
               style="width: 100%; height: 100%; object-fit: contain; display: block; margin: auto;" 
               onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <span style="display: none; width: 100%; height: 100%; align-items: center; justify-content: center; font-family: 'Orbitron', sans-serif; font-size: 0.75rem; font-weight: 700; color: #00e5ff; text-align: center; text-transform: uppercase;">${name}</span>
        `;
      } else {
        innerContent = `
          <span style="display: flex; width: 100%; height: 100%; align-items: center; justify-content: center; font-family: 'Orbitron', sans-serif; font-size: 0.75rem; font-weight: 700; color: #00e5ff; text-align: center; text-transform: uppercase;">${name}</span>
        `;
      }

      return `
        <div class="brand-tile" data-i="${i}" role="button" tabindex="0" aria-label="${name}" 
             style="display: flex !important; align-items: center !important; justify-content: center !important; background: transparent !important; border: none !important; box-shadow: none !important; padding: 6px !important; box-sizing: border-box !important;">
          <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; background: transparent !important;">
            ${innerContent}
          </div>
        </div>`;
    })
    .join("");

  const tiles = [...brandOrbit.children];
  const n = tiles.length;

  function layoutBrands() {
    const stageW = brandStage.clientWidth;
    const isMobile = window.innerWidth <= 720;

    const radiusX = isMobile ? stageW * 0.42 : Math.min(500, stageW * 0.40);
    const radiusY = isMobile ? 80 : 140;
    const radiusZ = 200;

    const step = (Math.PI * 2) / n;

    tiles.forEach((tile, i) => {
      let offset = i - brandIdx;
      if (offset > n / 2) offset -= n;
      if (offset < -n / 2) offset += n;

      const rad = offset * step;

      const x = Math.sin(rad) * radiusX;
      const y = Math.cos(rad) * radiusY;
      const zDepth = Math.cos(rad);
      const z = zDepth * radiusZ;

      const scale = 0.75 + zDepth * 0.25;
      const opacity = 0.2 + ((zDepth + 1) / 2) * 0.8;
      const blur = zDepth < 0 ? Math.abs(zDepth) * 3 : 0;

      tile.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) scale(${scale})`;
      tile.style.opacity = offset === 0 ? 1 : Math.max(0, opacity);
      tile.style.filter = offset === 0 ? "none" : `blur(${blur}px)`;
      tile.style.zIndex = Math.round(50 + z);
      tile.style.pointerEvents = zDepth > -0.5 ? "auto" : "none";
      tile.classList.toggle("is-active", offset === 0);
    });

    if (brandNameEl && brandsList[brandIdx]) {
      brandNameEl.textContent = brandsList[brandIdx].nombre;
    }
  }

  function goBrand(stepMove) {
    brandIdx = (brandIdx + stepMove + n) % n;
    layoutBrands();
  }

  function startBrandAuto() {
    clearInterval(brandTimer);
    if (brandPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    brandTimer = setInterval(() => goBrand(1), 2800);
  }

  function filterByBrand(brandObj) {
    const brandName = typeof brandObj === "object" ? brandObj.nombre : brandObj;
    const b = norm(brandName);
    const list = products.filter((p) => haystack(p).includes(b));
    showFiltered(list);
  }

  const prevBtn = document.getElementById("brandPrev");
  const nextBtn = document.getElementById("brandNext");
  const goBtn = document.getElementById("brandGo");
  const pauseBtn = document.getElementById("brandPause");

  if (prevBtn) prevBtn.onclick = () => { goBrand(-1); startBrandAuto(); };
  if (nextBtn) nextBtn.onclick = () => { goBrand(1); startBrandAuto(); };
  if (goBtn) goBtn.onclick = () => filterByBrand(brandsList[brandIdx]);

  if (pauseBtn) {
    pauseBtn.onclick = () => {
      brandPaused = !brandPaused;
      pauseBtn.textContent = brandPaused ? "▶" : "❚❚";
      startBrandAuto();
    };
  }

  let startX = 0;
  let dragging = false;
  let moved = false;

  brandStage.addEventListener("pointerdown", (e) => {
    dragging = true;
    moved = false;
    startX = e.clientX;
    clearInterval(brandTimer);
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 55) {
      goBrand(dx < 0 ? 1 : -1);
      startX = e.clientX;
      moved = true;
      brandStage.classList.add("dragging");
    }
  });

  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    brandStage.classList.remove("dragging");
    startBrandAuto();
  });


brandOrbit.onclick = (e) => {
    if (moved) return;

    const tile = e.target.closest(".brand-tile");
    if (!tile) return;

    const i = Number(tile.dataset.i);
    const brand = brandsList[i];

    const brandName = brand?.nombre || tile.getAttribute("data-brand");

    if (brandName) {
        window.location.href =
            `marca.html?nombre=${encodeURIComponent(brandName.toLowerCase())}`;
    } else {
        console.error("No se encontró el nombre de la marca:", brand);
    }
};


  window.addEventListener("resize", layoutBrands);
  layoutBrands();
  startBrandAuto();
  
}

// Plantilla estándar para tarjetas en index.html, app.js y ofertasDestacadas.js
function generarCardHTML(p) {
  const tienePromo = p.promocion && p.precio_promocion;
  const precioFinal = tienePromo ? p.precio_promocion : p.precio;
  
// Reemplaza el bloque de retorno (return) en tu función de dibujar tarjetas por este:
return `
  <a href="producto.html?id=${p.id}" class="product-card-link" style="text-decoration: none; color: inherit; display: block;">
    <div class="product-card" style="background:#fff; border-radius:18px; border:1px solid #e2e8f0; overflow:hidden; display:flex; flex-direction:column; box-shadow: 0 4px 15px rgba(0,0,0,0.02); transition: transform 0.2s;" onmouseover="this.style.transform='translateY(-4px)'" onmouseout="this.style.transform='translateY(0)'">
      
      <!-- Imagen -->
      <div style="height:180px; background:#f8fafc; border-radius:12px; padding:10px; display:flex; align-items:center; justify-content:center; margin: 12px 12px 0;">
        <img src="${p.imagen || 'assets/mousegamer.webp'}" alt="${p.nombre}" style="max-width:100%; max-height:100%; object-fit:contain;">
      </div>

      <!-- Información -->
      <div style="padding:16px; display:flex; flex-direction:column; gap:6px; flex:1;">
        <small style="color:#00a2ff; font-weight:800; text-transform:uppercase; font-size:11px;">${p.categoria || ''}</small>
        <h3 style="font-size:14px; margin:0; color:#0f172a; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
          ${p.nombre}
        </h3>
        <div style="margin-top:auto; padding-top:8px; display:flex; align-items:center; gap:8px;">
          ${tienePromo ? `<span style="text-decoration:line-through; color:#94a3b8; font-size:12px;">S/ ${Number(p.precio).toFixed(2)}</span>` : ''}
          <span style="color:#00a2ff; font-weight:800; font-size:17px;">S/ ${Number(precioFinal).toFixed(2)}</span>
        </div>
      </div>

      <!-- Botón visual (Span) -->
      <div style="padding: 0 16px 16px;">
        <span style="display:block; text-align:center; width:100%; padding:10px; border-radius:10px; background:#00a2ff; color:#fff; font-weight:800; box-sizing:border-box;">
          Ver detalle
        </span>
      </div>

    </div>
  </a>
`;
  
}

/* =========================================================
   INICIAR TIENDA
========================================================= */

loadProducts();
loadServices();

