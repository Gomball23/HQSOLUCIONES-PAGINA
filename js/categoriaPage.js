import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://rlkkazlysgfnnoxvmlfn.supabase.co";
const SUPABASE_KEY = "sb_publishable_dHDR3IVVlwtKMkRpD174sg_MK_f0sy3";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const normalizar = (texto) => {
  if (!texto) return '';
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
};

let productosBase = [];

document.addEventListener("DOMContentLoaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const catParam = urlParams.get('cat');
  const marcaParam = urlParams.get('marca');

  const eyebrowEl = document.getElementById('bannerEyebrow');
  const tituloEl = document.getElementById('categoriaTitulo');
  const searchInput = document.getElementById('searchInput');

  try {
    const { data: productos, error } = await supabase
      .from("productos")
      .select("*")
      .eq("activo", true);

    if (error) throw error;

    let filtrados = productos || [];

    // 1. Configurar Título y Filtro de Marca / Categoría
    if (marcaParam) {
      eyebrowEl.textContent = "MARCA OFICIAL";
      tituloEl.textContent = marcaParam;

      const marcaBuscada = normalizar(marcaParam);
      filtrados = filtrados.filter(p => {
        const marcaProd = normalizar(p.marca || p.nombre);
        return marcaProd.includes(marcaBuscada);
      });
    } else if (catParam) {
      const catBuscada = normalizar(catParam);
      eyebrowEl.textContent = "CATEGORÍA OFICIAL";
      tituloEl.textContent = catParam === 'todos' ? 'Todos los Productos' : catParam;

      if (catBuscada !== 'todos') {
        filtrados = filtrados.filter(p => {
          const catSupabase = normalizar(p.categoria);
          
          if (catBuscada.includes('laptop')) {
            return ['laptops', 'laptop', 'impresoras', 'impresora'].includes(catSupabase);
          } else if (catBuscada.includes('mouse')) {
            return ['mouses', 'mouse'].includes(catSupabase);
          } else if (catBuscada.includes('teclado')) {
            return ['teclados', 'teclado'].includes(catSupabase);
          } else if (catBuscada.includes('audifono')) {
            return ['audifonos', 'audifono'].includes(catSupabase);
          } else if (catBuscada.includes('microfono')) {
            return ['microfonos', 'microfono'].includes(catSupabase);
          } else if (catBuscada.includes('parlante')) {
            return ['parlantes', 'parlante'].includes(catSupabase);
          } else if (catBuscada.includes('mando')) {
            return ['mandos', 'mando'].includes(catSupabase);
          } else if (catBuscada.includes('componente') || catBuscada.includes('memoria')) {
            return ['memorias', 'memoria', 'ram', 'ssd', 'usb', 'componentes'].includes(catSupabase);
          }

          return catSupabase === catBuscada;
        });
      }
    } else {
      eyebrowEl.textContent = "CATÁLOGO OFICIAL";
      tituloEl.textContent = "Productos";
    }

    productosBase = filtrados;
    renderizarGrilla(productosBase);

    // 2. Buscador en tiempo real
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = normalizar(e.target.value);
        const resultados = productosBase.filter(p => {
          const nombre = normalizar(p.nombre);
          const desc = normalizar(p.descripcion);
          const cat = normalizar(p.categoria);
          return nombre.includes(query) || desc.includes(query) || cat.includes(query);
        });
        renderizarGrilla(resultados);
      });
    }

  } catch (err) {
    console.error("Error al cargar productos:", err);
    document.getElementById('categoriaGrid').innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: #ff7b7b; padding: 40px;">Error al conectar con la base de datos.</div>`;
  }
});

function renderizarGrilla(items) {
  const grid = document.getElementById('categoriaGrid');
  const conteoEl = document.getElementById('resultadosConteo');

  if (conteoEl) {
    conteoEl.textContent = `${items.length} producto(s) encontrado(s)`;
  }

  if (!grid) return;

  if (items.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: #64748b;">
        <h3 style="font-size: 20px; color: #0f172a; margin-bottom: 8px;">No se encontraron productos</h3>
        <p>Intenta con otro término de búsqueda o selecciona otra categoría.</p>
      </div>`;
    return;
  }

  grid.innerHTML = items.map(p => {
    const tienePromocion = p.promocion && p.precio_promocion;
    const precioFinal = tienePromocion ? p.precio_promocion : p.precio;
    const prodId = p.id || p.id_producto;

    return `
      <a href="producto.html?id=${prodId}" style="text-decoration: none; color: inherit; display: block; cursor: pointer;">
        <div class="product-card" style="background:#fff; border-radius:18px; border:1px solid #e2e8f0; overflow:hidden; display:flex; flex-direction:column; box-shadow: 0 10px 25px rgba(0,0,0,0.03); transition: transform 0.2s, box-shadow 0.2s; cursor: pointer;" onmouseover="this.style.transform='translateY(-4px)'; this.style.boxShadow='0 12px 25px rgba(0,162,255,0.15)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 10px 25px rgba(0,0,0,0.03)';">
          
          <div class="product-img" style="height:200px; padding:15px; display:flex; align-items:center; justify-content:center; background:linear-gradient(145deg, #e2effe, #f0f4f9);">
            ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}" style="max-width:100%; max-height:100%; object-fit:contain;">` : '📦'}
          </div>

          <div class="product-info" style="padding:18px; display:flex; flex-direction:column; gap:6px; flex:1;">
            <small style="color:#00a2ff; font-weight:800; text-transform:uppercase; font-size:11px;">${p.categoria || ''}</small>
            <h3 style="font-size:15px; margin:0; color:#0f172a; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${p.nombre}</h3>
            
            <div class="price-container" style="display:flex; align-items:center; gap:8px; margin-top:auto; padding-top:10px;">
              ${tienePromocion ? `<span style="text-decoration:line-through; color:#94a3b8; font-size:13px;">S/ ${Number(p.precio).toFixed(2)}</span>` : ''}
              <span style="color:#00a2ff; font-weight:800; font-size:18px;">S/ ${Number(precioFinal).toFixed(2)}</span>
            </div>

            <div style="margin-top:12px;">
              <span style="display:block; text-align:center; width:100%; padding:12px; border-radius:10px; background:#00a2ff; color:#fff; font-weight:800; box-sizing:border-box; cursor:pointer;">
                Ver detalle
              </span>
            </div>
          </div>

        </div>
      </a>
    `;
  }).join('');
}

