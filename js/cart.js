// js/cart.js

const NUMERO_WHATSAPP = "51916395044";

export function obtenerCarrito() {
  try {
    return JSON.parse(localStorage.getItem("carrito_hq")) || [];
  } catch (e) {
    return [];
  }
}

export function guardarCarrito(carrito) {
  localStorage.setItem("carrito_hq", JSON.stringify(carrito));
  actualizarContadorCarrito();
  renderizarCarritoFlotante();
}

export function agregarAlCarrito(producto) {
  let carrito = obtenerCarrito();
  const prodId = producto.id || producto.id_producto;

  const index = carrito.findIndex(item => (item.id || item.id_producto) === prodId);
  const tienePromo = producto.promocion && producto.precio_promocion;
  const precioFinal = tienePromo ? Number(producto.precio_promocion) : Number(producto.precio);

  if (index !== -1) {
    carrito[index].cantidad += 1;
  } else {
    carrito.push({
      id: prodId,
      nombre: producto.nombre,
      precio: precioFinal,
      imagen: producto.imagen || 'assets/mousegamer.webp',
      categoria: producto.categoria || '',
      cantidad: 1
    });
  }

  guardarCarrito(carrito);
  abrirCarrito();
}

export function actualizarContadorCarrito() {
  const carrito = obtenerCarrito();
  const totalCantidad = carrito.reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0);

  const insignias = document.querySelectorAll('#cartCount, .cart-count, .cart-count-badge');
  insignias.forEach(badge => {
    badge.textContent = totalCantidad;
  });
}

function limpiarCarritosDuplicados() {
  const antiguos = document.querySelectorAll('.cart-drawer:not(#cartDrawer), .drawer-cart, #cart-drawer');
  antiguos.forEach(el => el.remove());
}

function inyectarEstructuraCarrito() {
  limpiarCarritosDuplicados();

  if (document.getElementById('cartDrawerOverlay')) return;

  const drawerHTML = `
    <div id="cartDrawerOverlay" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(15,23,42,0.6); backdrop-filter:blur(3px); z-index:99998; opacity:0; transition: opacity 0.3s ease;"></div>

    <div id="cartDrawer" style="position:fixed; top:0; right:-450px; width:100%; max-width:400px; height:100%; background:#f8fafc; z-index:99999; box-shadow:-5px 0 25px rgba(0,0,0,0.15); display:flex; flex-direction:column; transition: right 0.3s ease-in-out; font-family: system-ui, -apple-system, sans-serif;">
      
      <!-- Cabecera -->
      <div style="padding:20px; border-bottom:1px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; background:#fff;">
        <h3 style="margin:0; font-size:18px; color:#0f172a; font-weight:800;">
          Tu carrito (<span id="cartDrawerQty">0</span>)
        </h3>
        <button id="btnCloseCart" style="border:none; background:none; font-size:22px; cursor:pointer; color:#64748b; font-weight:800; padding:4px 8px;">✕</button>
      </div>

      <!-- Lista de Productos -->
      <div id="cartDrawerItems" style="flex:1; overflow-y:auto; padding:20px;"></div>

      <!-- Footer con Totales y Botones de Pago / WhatsApp -->
      <div style="padding:20px; border-top:1px solid #e2e8f0; background:#fff;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <span style="font-size:18px; color:#0f172a; font-weight:800;">Subtotal</span>
          <span id="cartDrawerTotal" style="font-size:20px; font-weight:800; color:#0f172a;">S/. 0.00</span>
        </div>
        <p style="font-size:12px; color:#64748b; margin:0 0 16px 0;">El envío y los impuestos se calculan al pagar.</p>
        
        <div style="display:flex; flex-direction:column; gap:10px;">
          <a href="pagar.html" id="btnIrAPagar" style="display:block; text-align:center; width:100%; padding:14px; background:#6366f1; color:#fff; font-weight:800; border-radius:30px; text-decoration:none; box-sizing:border-box; font-size:15px; box-shadow:0 4px 12px rgba(99,102,241,0.3); transition:background 0.2s;">
            Ir a pagar
          </a>

          <a id="btnCotizarWA" target="_blank" style="display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:14px; background:#16a34a; color:#fff; font-weight:800; border-radius:30px; text-decoration:none; box-sizing:border-box; font-size:15px; box-shadow:0 4px 12px rgba(22,163,74,0.3); transition:background 0.2s;">
            💬 Cotizar por WhatsApp
          </a>
        </div>
      </div>

    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', drawerHTML);

  document.getElementById('cartDrawerOverlay').addEventListener('click', cerrarCarrito);
  document.getElementById('btnCloseCart').addEventListener('click', cerrarCarrito);
}

export function abrirCarrito() {
  inyectarEstructuraCarrito();
  renderizarCarritoFlotante();

  const overlay = document.getElementById('cartDrawerOverlay');
  const drawer = document.getElementById('cartDrawer');

  if (overlay && drawer) {
    overlay.style.display = 'block';
    setTimeout(() => {
      overlay.style.opacity = '1';
      drawer.style.right = '0';
    }, 10);
  }
}

export function cerrarCarrito() {
  const overlay = document.getElementById('cartDrawerOverlay');
  const drawer = document.getElementById('cartDrawer');

  if (overlay && drawer) {
    overlay.style.opacity = '0';
    drawer.style.right = '-450px';
    setTimeout(() => {
      overlay.style.display = 'none';
    }, 300);
  }
}

function renderizarCarritoFlotante() {
  const container = document.getElementById('cartDrawerItems');
  const totalEl = document.getElementById('cartDrawerTotal');
  const qtyEl = document.getElementById('cartDrawerQty');
  const btnIrAPagar = document.getElementById('btnIrAPagar');
  const btnCotizarWA = document.getElementById('btnCotizarWA');

  if (!container) return;

  const carrito = obtenerCarrito();
  actualizarContadorCarrito();

  const totalQty = carrito.reduce((acc, p) => acc + p.cantidad, 0);
  if (qtyEl) qtyEl.textContent = totalQty;

  if (carrito.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:50px 10px; color:#64748b;">
        <div style="font-size:40px; margin-bottom:10px;">🛒</div>
        <p style="margin:0; font-weight:700; color:#0f172a;">Tu carrito está vacío</p>
        <small style="display:block; margin-top:4px;">Agrega productos desde el catálogo.</small>
      </div>`;
    if (totalEl) totalEl.textContent = "S/. 0.00";
    if (btnIrAPagar) btnIrAPagar.style.display = "none";
    if (btnCotizarWA) btnCotizarWA.style.display = "none";
    return;
  }

  if (btnIrAPagar) btnIrAPagar.style.display = "block";
  if (btnCotizarWA) btnCotizarWA.style.display = "flex";

  let totalGeneral = 0;

  container.innerHTML = carrito.map((prod, index) => {
    const subtotal = prod.precio * prod.cantidad;
    totalGeneral += subtotal;

    return `
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:14px; background:#fff; border-radius:16px; padding:12px; border:1px solid #e2e8f0;">
        <img src="${prod.imagen}" alt="${prod.nombre}" style="width:60px; height:60px; object-fit:contain; background:#f8fafc; border-radius:12px; padding:4px;">
        
        <div style="flex:1; min-width:0;">
          <h4 style="margin:0 0 6px 0; font-size:13px; color:#0f172a; font-weight:600; line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${prod.nombre}</h4>
          <span style="color:#0f172a; font-weight:800; font-size:15px;">S/. ${Number(prod.precio).toFixed(2)}</span>
          <div style="margin-top:4px;">
            <button onclick="window.eliminarDelCart(${index})" style="border:none; background:none; color:#64748b; text-decoration:underline; cursor:pointer; font-size:12px; padding:0;">Quitar</button>
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:8px; background:#f1f5f9; padding:6px 10px; border-radius:20px;">
          <button onclick="window.cambiarCantidadCart(${index}, -1)" style="border:none; background:none; font-weight:800; cursor:pointer; font-size:16px;">-</button>
          <span style="font-size:14px; font-weight:800; min-width:16px; text-align:center;">${prod.cantidad}</span>
          <button onclick="window.cambiarCantidadCart(${index}, 1)" style="border:none; background:none; font-weight:800; cursor:pointer; font-size:16px;">+</button>
        </div>
      </div>
    `;
  }).join('');

  if (totalEl) totalEl.textContent = `S/. ${totalGeneral.toFixed(2)}`;

  if (btnCotizarWA) {
    let mensajeWA = `Hola H&Q Soluciones, me gustaría consultar por los siguientes productos de mi carrito:\n\n`;
    carrito.forEach(p => {
      mensajeWA += `• *${p.nombre}* (x${p.cantidad}) - S/. ${(p.precio * p.cantidad).toFixed(2)}\n`;
    });
    mensajeWA += `\n*TOTAL APROX:* S/. ${totalGeneral.toFixed(2)}`;
    btnCotizarWA.href = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensajeWA)}`;
  }
}

// Funciones globales expuestas
window.abrirCarrito = abrirCarrito;
window.cerrarCarrito = cerrarCarrito;
window.agregarAlCarrito = agregarAlCarrito;

window.cambiarCantidadCart = (index, cambio) => {
  let carrito = obtenerCarrito();
  carrito[index].cantidad += cambio;
  if (carrito[index].cantidad <= 0) carrito.splice(index, 1);
  guardarCarrito(carrito);
};

window.eliminarDelCart = (index) => {
  let carrito = obtenerCarrito();
  carrito.splice(index, 1);
  guardarCarrito(carrito);
};

window.addEventListener("storage", (e) => {
  if (e.key === "carrito_hq") {
    actualizarContadorCarrito();
    renderizarCarritoFlotante();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  limpiarCarritosDuplicados();
  inyectarEstructuraCarrito();
  cerrarCarrito();
  actualizarContadorCarrito();

  document.addEventListener("click", (e) => {
    const target = e.target.closest("#cartBtn, .cart-btn, .cart-btn-header");
    if (target) {
      e.preventDefault();
      abrirCarrito();
    }
  });
});