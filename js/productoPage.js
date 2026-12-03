import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { agregarAlCarrito, actualizarContadorCarrito } from "./cart.js";
const SUPABASE_URL = "https://rlkkazlysgfnnoxvmlfn.supabase.co";
const SUPABASE_KEY = "sb_publishable_dHDR3IVVlwtKMkRpD174sg_MK_f0sy3";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const NUMERO_WHATSAPP = "51916395044"; // Número de atención oficial

document.addEventListener("DOMContentLoaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const productoId = urlParams.get('id');

  if (!productoId) {
    window.location.href = "index.html";
    return;
  }

  await cargarDetalleProducto(productoId);
});

async function cargarDetalleProducto(id) {
  try {
    // 1. Consultar el producto actual por ID
    const { data: p, error } = await supabase
      .from("productos")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !p) {
      console.error("Producto no encontrado:", error);
      document.getElementById('productTitle').textContent = "Producto no encontrado";
      return;
    }

    // 2. Llenar los campos de la interfaz
    document.title = `${p.nombre} | H&Q Soluciones`;
    
    if (document.getElementById('breadcrumbCat')) document.getElementById('breadcrumbCat').textContent = p.categoria || "Productos";
    if (document.getElementById('breadcrumbNombre')) document.getElementById('breadcrumbNombre').textContent = p.nombre;
    
    document.getElementById('productBrand').textContent = `${p.marca || 'H&Q'} / ${p.categoria || ''}`;
    document.getElementById('productTitle').textContent = p.nombre;
    document.getElementById('productDescription').textContent = p.descripcion || "Sin descripción disponible.";
    document.getElementById('productSKU').textContent = `HQ-${p.id}`;

    // Imagen principal
    const mainImg = document.getElementById('mainImage');
    if (mainImg) mainImg.src = p.imagen || 'assets/mousegamer.webp';

    // Miniatura (click para cambiar imagen principal)
    const thumbnailsRow = document.getElementById('thumbnailsRow');
    if (thumbnailsRow) {
      thumbnailsRow.innerHTML = `
        <div style="width: 60px; height: 60px; border-radius: 12px; border: 2px solid #00a2ff; overflow: hidden; cursor: pointer; padding: 5px; background: #fff;">
          <img src="${p.imagen || 'assets/mousegamer.webp'}" style="width: 100%; height: 100%; object-fit: contain;">
        </div>
      `;
    }

    // Precios y Oferta
    const priceEl = document.getElementById('productPrice');
    const oldPriceEl = document.getElementById('productOldPrice');
    const tienePromo = p.promocion && p.precio_promocion;

    if (priceEl) {
      priceEl.textContent = `S/. ${Number(tienePromo ? p.precio_promocion : p.precio).toFixed(2)}`;
    }

    if (oldPriceEl) {
      if (tienePromo) {
        oldPriceEl.textContent = `S/. ${Number(p.precio).toFixed(2)}`;
        oldPriceEl.style.display = "inline";
      } else {
        oldPriceEl.style.display = "none";
      }
    }

    // Indicador de Stock
    const stockEl = document.getElementById('stockBadge');
    if (stockEl) {
      if (p.stock && p.stock <= 5) {
        stockEl.innerHTML = `🟠 ÚLTIMAS UNIDADES (${p.stock} disponibles)`;
        stockEl.style.color = "#d97706";
      } else {
        stockEl.innerHTML = `🟢 STOCK DISPONIBLE`;
        stockEl.style.color = "#16a34a";
      }
    }

    // Configurar enlace directo a WhatsApp
    const btnWA = document.getElementById('btnWhatsApp');
    if (btnWA) {
      const mensajeWA = `Hola H&Q Soluciones, estoy interesado en comprar el producto: *${p.nombre}* (S/. ${tienePromo ? p.precio_promocion : p.precio}). ¿Tienen disponibilidad?`;
      btnWA.href = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensajeWA)}`;
    }

// Vinculación real del botón "Agregar al carrito"
    const btnCart = document.getElementById('btnAddToCart') || document.querySelector('.btn-add-cart') || document.querySelectorAll('button')[0];
    
    if (btnCart) {
      btnCart.onclick = () => {
        agregarAlCarrito(p);
      };
    }
    // 3. Cargar la sección "Combina con"
    await cargarProductosRelacionados(p.id, p.categoria);

    

  } catch (err) {
    console.error("Error al cargar producto:", err);
  }
}

async function cargarProductosRelacionados(idActual, categoria) {
  const grid = document.getElementById('combinaGrid');
  if (!grid) return;

  try {
    let productosSugeridos = [];

    // 1. Buscar primero productos activos de la MISMA categoría (excluyendo el producto actual)
    if (categoria) {
      const { data: deMismaCategoria, error: errCat } = await supabase
        .from("productos")
        .select("*")
        .eq("activo", true)
        .neq("id", idActual)
        .ilike("categoria", `%${categoria}%`)
        .limit(10);

      if (!errCat && deMismaCategoria) {
        productosSugeridos = deMismaCategoria;
      }
    }

    // 2. Si hay menos de 6 productos de la misma categoría, rellenar con otros productos activos
    if (productosSugeridos.length < 6) {
      const idsAExcluir = [idActual, ...productosSugeridos.map(p => p.id)];
      
      const { data: otrosProductos, error: errOtros } = await supabase
        .from("productos")
        .select("*")
        .eq("activo", true)
        .not("id", "in", `(${idsAExcluir.join(',')})`)
        .limit(6 - productosSugeridos.length);

      if (!errOtros && otrosProductos) {
        productosSugeridos = [...productosSugeridos, ...otrosProductos];
      }
    }

    if (productosSugeridos.length === 0) {
      grid.innerHTML = `<p style="color: #64748b; grid-column: 1 / -1;">No hay productos sugeridos en este momento.</p>`;
      return;
    }

    // 3. Renderizar las tarjetas con enlace a producto.html
    grid.innerHTML = productosSugeridos.map(prod => {
      const tienePromo = prod.promocion && prod.precio_promocion;
      const precioFinal = tienePromo ? prod.precio_promocion : prod.precio;

      return `
        <a href="producto.html?id=${prod.id}" style="text-decoration: none; color: inherit; display: block; cursor: pointer;">
          <div style="background: #ffffff; border-radius: 18px; border: 1px solid #e2e8f0; overflow: hidden; padding: 16px; display: flex; flex-direction: column; gap: 10px; transition: transform 0.2s, box-shadow 0.2s; cursor: pointer;" onmouseover="this.style.transform='translateY(-4px)'; this.style.boxShadow='0 10px 20px rgba(0,0,0,0.05)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none';">
            
            <div style="height: 160px; background: #f8fafc; border-radius: 12px; padding: 10px; display: flex; align-items: center; justify-content: center;">
              <img src="${prod.imagen || 'assets/mousegamer.webp'}" alt="${prod.nombre}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
            </div>

            <div style="display: flex; flex-direction: column; gap: 4px; flex: 1;">
              <small style="color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700;">${prod.categoria || ''}</small>
              <h4 style="font-size: 14px; margin: 0; color: #0f172a; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                ${prod.nombre}
              </h4>
              <div style="font-size: 16px; font-weight: 800; color: #00a2ff; margin-top: auto; padding-top: 6px;">
                S/. ${Number(precioFinal).toFixed(2)}
              </div>
            </div>

            <span style="display: block; text-align: center; width: 100%; padding: 10px; border-radius: 10px; background: #00a2ff; color: #fff; font-weight: 700; font-size: 13px; box-sizing: border-box; margin-top: 4px;">
              Ver detalle
            </span>

          </div>
        </a>
      `;
    }).join('');

  } catch (err) {
    console.error("Error al cargar productos relacionados:", err);
  }
}