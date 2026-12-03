
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// ==========================================
// 1. CONFIGURACIÓN SUPABASE
// ==========================================

const SUPABASE_URL = "https://rlkkazlysgfnnoxvmlfn.supabase.co";
const SUPABASE_KEY = "sb_publishable_dHDR3IVVlwtKMkRpD174sg_MK_f0sy3";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const NUMERO_WHATSAPP = "51916395044";
const BUCKET_COMPROBANTES = "comprobantes";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// ==========================================
// 2. VARIABLES GLOBALES
// ==========================================

let pasoActual = 1;
let metodoPagoSeleccionado = "WhatsApp";
let codigoPedidoGenerado = "";
let archivoComprobanteSeleccionado = null;
let procesandoPedido = false;

// ==========================================
// 3. INICIALIZACIÓN
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    renderizarResumen();
    inicializarSelectorComprobante();
});

// ==========================================
// 4. OBTENER CARRITO
// ==========================================

function obtenerCarrito() {
    try {
        const carrito = JSON.parse(
            localStorage.getItem("carrito_hq")
        );

        return Array.isArray(carrito) ? carrito : [];

    } catch (error) {
        console.error("Error leyendo carrito:", error);
        return [];
    }
}

// ==========================================
// 5. MOSTRAR RESUMEN DEL CARRITO
// ==========================================

function renderizarResumen() {

    const container = document.getElementById("summaryItemsList");
    const subtotalEl = document.getElementById("lblSubtotal");
    const totalEl = document.getElementById("lblTotal");
    const qtyEl = document.getElementById("lblQtyTotal");

    if (!container) return;

    const carrito = obtenerCarrito();

    if (carrito.length === 0 && pasoActual !== 3) {
        window.location.href = "index.html";
        return;
    }

    let totalGeneral = 0;
    let totalQty = 0;

    container.innerHTML = carrito.map((p, index) => {

        const precio = Number(p.precio) || 0;
        const cantidad = Number(p.cantidad) || 0;

        const subtotal = precio * cantidad;

        totalGeneral += subtotal;
        totalQty += cantidad;

        return `
            <div class="item-row">

                <img
                    src="${p.imagen || ''}"
                    alt=""
                    class="item-img"
                >

                <div class="item-info">

                    <h5>${p.nombre || 'Producto'}</h5>

                    <div style="display:flex;align-items:center;gap:8px;">

                        <button
                            onclick="window.modificarCantidad(${index}, -1)"
                            style="border:1px solid #cbd5e1;background:#fff;border-radius:50%;width:24px;height:24px;cursor:pointer;">
                            -
                        </button>

                        <span style="font-size:12px;font-weight:800;">
                            ${cantidad}
                        </span>

                        <button
                            onclick="window.modificarCantidad(${index}, 1)"
                            style="border:1px solid #cbd5e1;background:#fff;border-radius:50%;width:24px;height:24px;cursor:pointer;">
                            +
                        </button>

                    </div>

                </div>

                <div class="item-price">
                    S/ ${subtotal.toFixed(2)}
                </div>

            </div>
        `;

    }).join("");

    if (qtyEl) qtyEl.textContent = totalQty;

    if (subtotalEl) {
        subtotalEl.textContent = `S/ ${totalGeneral.toFixed(2)}`;
    }

    if (totalEl) {
        totalEl.textContent = `S/ ${totalGeneral.toFixed(2)}`;
    }
}

// ==========================================
// 6. MODIFICAR CANTIDADES
// ==========================================

window.modificarCantidad = (index, cambio) => {

    if (pasoActual !== 1) return;

    const carrito = obtenerCarrito();

    if (!carrito[index]) return;

    carrito[index].cantidad += cambio;

    if (carrito[index].cantidad <= 0) {
        carrito.splice(index, 1);
    }

    localStorage.setItem(
        "carrito_hq",
        JSON.stringify(carrito)
    );

    renderizarResumen();
};

// ==========================================
// 7. SELECCIONAR MÉTODO DE PAGO
// ==========================================

window.seleccionarPago = (metodo) => {

    metodoPagoSeleccionado = metodo;

    document.querySelectorAll(".payment-option").forEach(opt => {
        opt.classList.remove("selected");
    });

    const radio = document.querySelector(
        `input[name="payMethod"][value="${metodo}"]`
    );

    if (radio) {

        radio.checked = true;

        radio.closest(".payment-option")?.classList.add("selected");
    }
};

// ==========================================
// 8. SELECTOR DE COMPROBANTE Y VISTA PREVIA
// ==========================================

function inicializarSelectorComprobante() {

    const input = document.getElementById("fileComprobante");
    const box = document.getElementById("previewComprobanteBox");
    const dropZone = document.getElementById("dropZoneComprobante");

    if (!input || !box) {
        console.error("No se encontró el selector de comprobantes.");
        return;
    }

    input.addEventListener("change", (event) => {

        const file = event.target.files?.[0];

        if (!file) return;

        const formatosPermitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        // Validar formato
        if (!formatosPermitidos.includes(file.type)) {

            alert("Formato no permitido. Utiliza JPG, PNG o WEBP.");

            input.value = "";
            archivoComprobanteSeleccionado = null;

            return;
        }

        // Validar tamaño
        if (file.size > MAX_FILE_SIZE) {

            alert("El comprobante no puede superar los 5 MB.");

            input.value = "";
            archivoComprobanteSeleccionado = null;

            return;
        }

        archivoComprobanteSeleccionado = file;

        const reader = new FileReader();

        reader.onload = (e) => {

            box.innerHTML = "";

            const img = document.createElement("img");

            img.src = e.target.result;
            img.alt = "Vista previa del comprobante";

            img.style.maxHeight = "160px";
            img.style.maxWidth = "100%";
            img.style.objectFit = "contain";
            img.style.borderRadius = "8px";
            img.style.marginBottom = "8px";

            const mensaje = document.createElement("p");

            mensaje.textContent = "✓ Comprobante seleccionado correctamente";
            mensaje.style.color = "#16a34a";
            mensaje.style.fontWeight = "800";
            mensaje.style.fontSize = "13px";

            const nombreArchivo = document.createElement("small");

            nombreArchivo.textContent = file.name;
            nombreArchivo.style.color = "#64748b";
            nombreArchivo.style.display = "block";

            const cambiar = document.createElement("small");

            cambiar.textContent = "Haz clic para cambiar la imagen";
            cambiar.style.color = "#0284c7";

            box.appendChild(img);
            box.appendChild(mensaje);
            box.appendChild(nombreArchivo);
            box.appendChild(cambiar);

            if (dropZone) {
                dropZone.style.borderColor = "#16a34a";
            }
        };

        reader.onerror = () => {
            alert("No se pudo leer la imagen seleccionada.");
            archivoComprobanteSeleccionado = null;
            input.value = "";
        };

        reader.readAsDataURL(file);

    });
}

// ==========================================
// 9. AVANZAR ENTRE LOS TRES PASOS
// ==========================================

window.avanzarPaso = async () => {

    if (procesandoPedido) return;

    const btn = document.getElementById("btnMainStepAction");

    // --------------------------------------
    // PASO 1: DATOS DEL CLIENTE
    // --------------------------------------

    if (pasoActual === 1) {

        const nombre = document.getElementById("txtNombre")?.value.trim();
        const apellido = document.getElementById("txtApellido")?.value.trim();
        const email = document.getElementById("txtEmail")?.value.trim();
        const tel = document.getElementById("txtTelefono")?.value.trim();

        if (!nombre || !apellido || !email || !tel) {
            alert("Completa todos los datos obligatorios.");
            return;
        }

        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (!emailValido) {
            alert("Ingresa un correo electrónico válido.");
            return;
        }

        pasoActual = 2;

        document.getElementById("paso1View").style.display = "none";
        document.getElementById("paso2View").style.display = "block";

        document.getElementById("resumenContactoNombre").textContent =
            `${nombre} ${apellido}`;

        document.getElementById("resumenContactoEmail").textContent = email;

        document.getElementById("resumenContactoTel").textContent =
            `+51 ${tel}`;

        document.getElementById("stepCircle2").classList.add("active");

        document.getElementById("stepperProgress").style.width = "50%";

        if (btn) {
            btn.textContent = "Confirmar pedido";
        }

        return;
    }

    // --------------------------------------
    // PASO 2: REGISTRAR PEDIDO
    // --------------------------------------

    if (pasoActual === 2) {

        procesandoPedido = true;

        if (btn) {
            btn.disabled = true;
            btn.textContent = "Guardando pedido...";
        }

        try {

            const guardadoExitoso = await registrarPedidoEnSupabase();

            if (!guardadoExitoso) return;

            pasoActual = 3;

            document.getElementById("paso2View").style.display = "none";
            document.getElementById("paso3View").style.display = "block";

            document.getElementById("stepCircle3").classList.add("active");

            document.getElementById("stepperProgress").style.width = "100%";

            document.getElementById("lblCodigoPedido").textContent =
                `#${codigoPedidoGenerado}`;

            document.getElementById("confirmMetodo").textContent =
                metodoPagoSeleccionado;

            if (btn) {
                btn.textContent = "Enviar comprobante por WhatsApp 💬";
            }

        } finally {

            procesandoPedido = false;

            if (btn) btn.disabled = false;
        }

        return;
    }

    // --------------------------------------
    // PASO 3: ENVIAR COMPROBANTE
    // --------------------------------------

    if (pasoActual === 3) {

        await window.enviarComprobanteWhatsApp();
    }
};

// ==========================================
// 10. REGISTRAR PEDIDO EN SUPABASE
// ==========================================

async function registrarPedidoEnSupabase() {

    const carrito = obtenerCarrito();

    if (!carrito.length) {
        alert("Tu carrito está vacío.");
        return false;
    }

    const nombre =
        `${document.getElementById("txtNombre").value.trim()} ${document.getElementById("txtApellido").value.trim()}`;

    const tel = document.getElementById("txtTelefono").value.trim();

    const email = document.getElementById("txtEmail").value.trim();

    const totalGeneral = carrito.reduce((acc, p) => {

        return acc +
            ((Number(p.precio) || 0) * (Number(p.cantidad) || 0));

    }, 0);

    if (!Number.isFinite(totalGeneral) || totalGeneral <= 0) {
        alert("El total del pedido no es válido.");
        return false;
    }

    codigoPedidoGenerado =
        `HQ-${Math.floor(10000000 + Math.random() * 90000000)}`;

    try {

        const { error } = await supabase
            .from("pedidos")
            .insert({
                codigo: codigoPedidoGenerado,
                cliente_nombre: nombre,
                cliente_telefono: tel,
                cliente_email: email,
                metodo_pago: metodoPagoSeleccionado,
                total: Number(totalGeneral.toFixed(2)),
                estado: "pendiente"
            });

        if (error) {
            console.error("Error registrando pedido:", error);
            alert("Error al guardar el pedido: " + error.message);
            return false;
        }

        console.log("Pedido registrado:", codigoPedidoGenerado);

        return true;

    } catch (error) {

        console.error("Error inesperado registrando pedido:", error);

        alert("No se pudo conectar con Supabase.");

        return false;
    }
}

// ==========================================
// 11. SUBIR COMPROBANTE A SUPABASE STORAGE
// ==========================================

async function subirComprobanteASupabaseStorage() {

    if (!archivoComprobanteSeleccionado) {
        throw new Error("Debes seleccionar un comprobante.");
    }

    if (!codigoPedidoGenerado) {
        throw new Error("No existe un código de pedido.");
    }

    const archivo = archivoComprobanteSeleccionado;

    const extension = archivo.name.split(".").pop().toLowerCase();

    const nombreArchivo =
        `${codigoPedidoGenerado}_${Date.now()}.${extension}`;

    // El bucket ya se llama comprobantes.
    // Guardamos directamente el archivo en su raíz.
    const rutaArchivo = nombreArchivo;

    try {

        const { data, error } = await supabase.storage
            .from(BUCKET_COMPROBANTES)
            .upload(rutaArchivo, archivo, {
                cacheControl: "3600",
                upsert: false,
                contentType: archivo.type
            });

        if (error) {
            console.error("Error de Storage:", error);
            throw new Error(error.message);
        }

        console.log("Archivo subido:", data.path);

        const { data: publicData } = supabase.storage
            .from(BUCKET_COMPROBANTES)
            .getPublicUrl(data.path);

        const publicUrl = publicData?.publicUrl;

        if (!publicUrl) {
            throw new Error("No se pudo obtener la URL pública.");
        }

        // Guardar URL en el pedido
        const { error: updateError } = await supabase
            .from("pedidos")
            .update({
                comprobante_url: publicUrl
            })
            .eq("codigo", codigoPedidoGenerado);

        if (updateError) {

            console.error("Error guardando URL:", updateError);

            throw new Error(
                "El archivo se subió, pero no se pudo vincular al pedido: " +
                updateError.message
            );
        }

        console.log("Comprobante vinculado al pedido:", publicUrl);

        return publicUrl;

    } catch (error) {

        console.error("Error subiendo comprobante:", error);

        throw error;
    }
}

// ==========================================
// 12. ENVIAR PEDIDO Y COMPROBANTE POR WHATSAPP
// ==========================================

window.enviarComprobanteWhatsApp = async () => {

    if (procesandoPedido) return;

    if (!codigoPedidoGenerado) {
        alert("No se encontró el código del pedido.");
        return;
    }

    // Exigir comprobante para continuar
    if (!archivoComprobanteSeleccionado) {
        alert("Primero debes seleccionar tu comprobante de pago.");
        document.getElementById("fileComprobante")?.click();
        return;
    }

    procesandoPedido = true;

    const btn = document.getElementById("btnMainStepAction");

    if (btn) {
        btn.disabled = true;
        btn.textContent = "Subiendo comprobante...";
    }

    try {

        // 1. Subir imagen
        const urlImagenComprobante =
            await subirComprobanteASupabaseStorage();

        // 2. Obtener datos
        const carrito = obtenerCarrito();

        const nombre =
            `${document.getElementById("txtNombre").value.trim()} ${document.getElementById("txtApellido").value.trim()}`;

        const total = carrito.reduce((acc, p) => {

            return acc +
                ((Number(p.precio) || 0) * (Number(p.cantidad) || 0));

        }, 0);

        // 3. Crear mensaje
        let mensajeWA =
            `Hola H&Q Soluciones, realicé la compra del pedido *#${codigoPedidoGenerado}*:\n\n`;

        mensajeWA += `👤 *Cliente:* ${nombre}\n`;

        mensajeWA += `💳 *Método de pago:* ${metodoPagoSeleccionado}\n`;

        mensajeWA += `📦 *Productos:*\n`;

        carrito.forEach(p => {

            mensajeWA +=
                `• ${p.nombre} (x${p.cantidad}) - S/ ${(Number(p.precio) * Number(p.cantidad)).toFixed(2)}\n`;

        });

        mensajeWA += `\n💰 *TOTAL:* S/ ${total.toFixed(2)}\n`;

        mensajeWA +=
            `\n🖼️ *Comprobante de pago:*\n${urlImagenComprobante}`;

        // 4. Limpiar carrito después de subir y vincular
        localStorage.removeItem("carrito_hq");

        // 5. Redirigir a WhatsApp
        const urlWA =
            `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensajeWA)}`;

        window.location.href = urlWA;

    } catch (error) {

        console.error("Error enviando comprobante:", error);

        alert(
            "No se pudo procesar el comprobante.\n\n" +
            error.message +
            "\n\nVerifica tu conexión y vuelve a intentarlo."
        );

    } finally {

        procesandoPedido = false;

        if (btn) {
            btn.disabled = false;
            btn.textContent = "Enviar comprobante por WhatsApp 💬";
        }
    }
};

// ==========================================
// 13. WHATSAPP DE SOPORTE
// ==========================================

window.abrirWhatsAppSoporte = () => {

    const msg =
        `Hola H&Q Soluciones, necesito ayuda con mi pedido #${codigoPedidoGenerado}`;

    const url =
        `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(msg)}`;

    window.open(url, "_blank");
};
