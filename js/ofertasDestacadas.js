import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://rlkkazlysgfnnoxvmlfn.supabase.co";
const SUPABASE_KEY = "sb_publishable_dHDR3IVVlwtKMkRpD174sg_MK_f0sy3";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

document.addEventListener("DOMContentLoaded", async () => {
  await cargarProductosDestacados();
});

async function cargarProductosDestacados() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  try {
    const { data: products, error } = await supabase
      .from("productos")
      .select("*")
      .eq("activo", true);

    if (error || !products) {
      grid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: #ef4444;">Error al cargar productos de la base de datos.</p>`;
      return;
    }

    renderGrid(products);

    // Manejo de eventos de clic en las pestañas de categorías
    const catButtons = document.querySelectorAll(".category-row button, .category-row .category");
    catButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        catButtons.forEach((b) => b.classList.remove("active"));
        e.currentTarget.classList.add("active");

        const selectedCat = (e.currentTarget.getAttribute("data-category") || e.currentTarget.textContent).toLowerCase().trim();

        if (selectedCat === "todos") {
          renderGrid(products);
        } else {
          const filtered = products.filter((p) => {
            const cat = (p.categoria || "").toLowerCase();
            const subcat = (p.subcategoria || "").toLowerCase();
            const nombre = (p.nombre || "").toLowerCase();

            // 🎧 PERIFÉRICOS: Entrada y salida de audio únicamente
            if (selectedCat === "perifericos" || selectedCat === "periféricos") {
              return (
                cat.includes("audifono") || cat.includes("audífonos") || cat.includes("parlante") || cat.includes("microfono") || cat.includes("micrófono") || cat.includes("audio") ||
                subcat.includes("audifono") || subcat.includes("parlante") || subcat.includes("microfono") ||
                nombre.includes("audifono") || nombre.includes("parlante") || nombre.includes("microfono")
              );
            }

            // ⌨️ ACCESORIOS: Teclados, Mouses, Mousepads, Cables, Fundas, etc.
            if (selectedCat === "accesorios") {
              return (
                cat.includes("accesorio") || cat.includes("teclado") || cat.includes("mouse") ||
                subcat.includes("teclado") || subcat.includes("mouse") ||
                nombre.includes("teclado") || nombre.includes("mouse") || nombre.includes("pad") || nombre.includes("cable") || nombre.includes("funda")
              );
            }

            // 💻 LAPTOPS
            if (selectedCat === "laptops") {
              return cat.includes("laptop") || subcat.includes("laptop") || nombre.includes("laptop") || nombre.includes("notebook");
            }

            // 💾 COMPONENTES: Memorias, SSD, RAM, Discos, Tarjetas, etc.
            if (selectedCat === "componentes") {
              return (
                cat.includes("componente") || cat.includes("memoria") || cat.includes("ssd") || cat.includes("ram") ||
                subcat.includes("memoria") || subcat.includes("ssd") || subcat.includes("ram") ||
                nombre.includes("ram") || nombre.includes("ssd") || nombre.includes("disco")
              );
            }

            return cat.includes(selectedCat) || subcat.includes(selectedCat);
          });

          renderGrid(filtered);
        }
      });
    });
  } catch (err) {
    console.error("Error en ofertasDestacadas:", err);
  }
}

function renderGrid(items) {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  if (items.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #64748b;">
        <h3 style="font-size: 18px; color: #0f172a; margin-bottom: 6px;">No hay productos registrados en esta categoría</h3>
        <p style="font-size: 14px;">Prueba seleccionando otra categoría o la pestaña Todos.</p>
      </div>`;
    return;
  }

  grid.innerHTML = items
    .map((p) => {
      const tienePromo = p.promocion && p.precio_promocion;
      const precioFinal = tienePromo ? p.precio_promocion : (p.precio || 0);

      return `
        <a href="producto.html?id=${p.id}" style="text-decoration: none; color: inherit; display: block; cursor: pointer;">
          <div style="background:#fff; border-radius:18px; border:1px solid #e2e8f0; overflow:hidden; padding:16px; display:flex; flex-direction:column; gap:10px; transition: transform 0.2s, box-shadow 0.2s; cursor: pointer;" onmouseover="this.style.transform='translateY(-4px)'; this.style.boxShadow='0 10px 20px rgba(0,0,0,0.05)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none';">
            
            <div style="height:160px; background:#f8fafc; border-radius:12px; padding:10px; display:flex; align-items:center; justify-content:center;">
              <img src="${p.imagen || 'assets/mousegamer.webp'}" alt="${p.nombre}" style="max-width:100%; max-height:100%; object-fit:contain;">
            </div>

            <div style="display:flex; flex-direction:column; gap:4px; flex:1;">
              <small style="color:#00a2ff; font-weight:800; font-size:11px; text-transform:uppercase;">${p.categoria || p.subcategoria || ''}</small>
              <h3 style="font-size:14px; margin:0; color:#0f172a; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${p.nombre}</h3>
              
              <div style="margin-top:auto; padding-top:6px; display:flex; align-items:center; gap:8px;">
                ${tienePromo ? `<span style="text-decoration:line-through; color:#94a3b8; font-size:12px;">S/ ${Number(p.precio).toFixed(2)}</span>` : ''}
                <span style="color:#00a2ff; font-weight:800; font-size:17px;">S/ ${Number(precioFinal).toFixed(2)}</span>
              </div>
            </div>

            <span style="display:block; text-align:center; width:100%; padding:10px; border-radius:10px; background:#00a2ff; color:#fff; font-weight:800; font-size:13px; box-sizing:border-box;">
              Ver detalle
            </span>

          </div>
        </a>
      `;
    })
    .join("");
}