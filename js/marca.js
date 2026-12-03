import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// ==========================================
// CONFIGURACIÓN DE SUPABASE
// ==========================================

const SUPABASE_URL = "https://rlkkazlysgfnnoxvmlfn.supabase.co";
const SUPABASE_KEY = "sb_publishable_dHDR3IVVlwtKMkRpD174sg_MK_f0sy3";

// ¡ESTA LÍNEA FALTABA! Aquí se inicializa la constante supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    let brandNameParam = urlParams.get('nombre') || urlParams.get('marca');

    if (!brandNameParam) {
      if (document.getElementById('brandTitle')) {
        document.getElementById('brandTitle').textContent = "Marca no especificada";
      }
      if (document.getElementById('brandProductGrid')) {
        document.getElementById('brandProductGrid').innerHTML = '<p style="grid-column: 1/-1; text-align:center;">Vuelve al inicio y selecciona una marca válida.</p>';
      }
      return;
    }

    brandNameParam = decodeURIComponent(brandNameParam);
    const formattedBrandName = brandNameParam.charAt(0).toUpperCase() + brandNameParam.slice(1);
    
    // Asignar inmediatamente el título y corregir la sintaxis del título de la pestaña
    if (document.getElementById('brandTitle')) {
      document.getElementById('brandTitle').textContent = formattedBrandName;
    }
    document.title = `${formattedBrandName} | H&Q Soluciones`;

    await fetchAndRenderBrandData(formattedBrandName);
  } catch (err) {
    console.error("Error general en marca.js:", err);
  }
});

async function fetchAndRenderBrandData(brandName) {
  const grid = document.getElementById('brandProductGrid');
  const subcatRow = document.getElementById('brandSubcategories');

  try {
    // Consultar a Supabase los productos de esta marca
    const { data: products, error } = await supabase
      .from("productos")
      .select("*")
      .ilike("marca", `%${brandName}%`);

    if (error) {
      console.error("Error de Supabase:", error);
      if (grid) grid.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: #ff7b7b;">Error al cargar la base de datos.</div>`;
      return;
    }

    if (!products || products.length === 0) {
      if (grid) grid.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--muted);">No hay productos registrados actualmente para ${brandName}.</div>`;
      if (subcatRow) subcatRow.innerHTML = '';
      return;
    }

    // =========================================================================
    // DINÁMICO: Extrae las categorías reales existentes para esta marca específica
    // =========================================================================
    const rawCategories = products.map(p => p.categoria || p.subcategoria || 'General');
    // Capitaliza la primera letra de cada categoría para que se vea ordenado
    const uniqueCategories = [...new Set(rawCategories.map(c => c.charAt(0).toUpperCase() + c.slice(1).toLowerCase()))];
    
    const categoriesList = ['Todos', ...uniqueCategories];

    if (subcatRow) {
      subcatRow.innerHTML = categoriesList.map((cat, index) => `
        <button class="category ${index === 0 ? 'active' : ''}" data-cat="${cat.toLowerCase()}">
          ${cat}
        </button>
      `).join('');
    }

    const renderGrid = (items) => {
      if (!grid) return;

      if (items.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--muted);">No hay productos en esta categoría.</div>`;
        return;
      }

      grid.innerHTML = items.map(p => {
        const tienePromo = p.promocion && p.precio_promocion;
        const precioFinal = tienePromo ? p.precio_promocion : (p.precio || 0);
        const prodId = p.id || p.id_producto;

        return `
          <a href="producto.html?id=${prodId}" style="text-decoration: none; color: inherit; display: block; cursor: pointer;">
            <div class="brand-product-card" style="cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;" onmouseover="this.style.transform='translateY(-4px)'" onmouseout="this.style.transform='translateY(0)'">
              <div class="brand-product-img">
                ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}">` : '📦'}
              </div>
              <div class="brand-product-info">
                <small>${p.categoria || p.subcategoria || brandName}</small>
                <h3>${p.nombre}</h3>
                <div class="price" style="display:flex; align-items:center; gap:8px;">
                  ${tienePromo ? `<span style="text-decoration:line-through; color:#94a3b8; font-size:12px;">S/ ${Number(p.precio).toFixed(2)}</span>` : ''}
                  <span style="color:#00a2ff; font-weight:800;">S/ ${Number(precioFinal).toFixed(2)}</span>
                </div>
                <span class="btn primary" style="display:block; text-align:center; margin-top:8px; cursor:pointer;">Ver detalle</span>
              </div>
            </div>
          </a>
        `;
      }).join('');
    };

    renderGrid(products);

    // Eventos de clic para filtrar según el botón dinámico presionado
    if (subcatRow) {
      subcatRow.querySelectorAll('.category').forEach(btn => {
        btn.addEventListener('click', (e) => {
          subcatRow.querySelectorAll('.category').forEach(b => b.classList.remove('active'));
          e.currentTarget.classList.add('active');

          const selectedCat = e.currentTarget.getAttribute('data-cat');
          
          if (selectedCat === 'todos') {
            renderGrid(products);
          } else {
            const filtered = products.filter(p => {
              const productCat = (p.categoria || p.subcategoria || '').toLowerCase().trim();
              return productCat === selectedCat;
            });
            renderGrid(filtered);
          }
        });
      });
    }

  } catch (err) {
    console.error("Excepción en fetchAndRenderBrandData:", err);
    if (grid) grid.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: #ff7b7b;">Error inesperado al procesar los datos.</div>`;
  }
}