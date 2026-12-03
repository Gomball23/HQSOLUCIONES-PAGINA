
document.addEventListener("DOMContentLoaded", () => {
    const carousel = document.querySelector(".hero-carousel");
    if (!carousel) {
        console.error("No se encontró .hero-carousel");
        return;
    }

    const slides = Array.from(carousel.querySelectorAll(".hero-slide"));
    const dots = Array.from(
        carousel.querySelectorAll(".hero-carousel-dots button")
    );

const prev = carousel.querySelector(".hero-carousel-arrow.prev");
const next = carousel.querySelector(".hero-carousel-arrow.next");

    // Rutas de las imágenes del proyecto
    const images = [
        "assets/hero-tecnologia.jpg",
        "assets/hero-productos.jpg",
        "assets/hero-servicio.jpg"
    ];

    // Asignar las imágenes a las diapositivas
// Asignar y comprobar las imágenes de las diapositivas
slides.forEach((slide, index) => {
    if (!images[index]) return;

    const image = new Image();

    image.onload = () => {
        slide.style.setProperty(
            "--hero-image",
            `url("${image.src}")`
        );

        console.log("Imagen cargada correctamente:", image.src);
    };

    image.onerror = () => {
        console.error("ERROR: No se encontró la imagen:", image.src);
    };

    image.src = new URL(images[index], document.baseURI).href;
});

    if (!slides.length) return;

    let current = Math.max(
        0,
        slides.findIndex(slide => slide.classList.contains("active"))
    );

    let timer = null;

    function showSlide(index) {
        current = (index + slides.length) % slides.length;

        slides.forEach((slide, i) => {
            slide.classList.toggle("active", i === current);
        });

        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === current);
        });
    }

    function startTimer() {
        clearInterval(timer);
        timer = setInterval(() => showSlide(current + 1), 5000);
    }

    if (prev) {
        prev.addEventListener("click", () => {
            showSlide(current - 1);
            startTimer();
        });
    }

    if (next) {
        next.addEventListener("click", () => {
            showSlide(current + 1);
            startTimer();
        });
    }

    dots.forEach((dot, index) => {
        dot.addEventListener("click", () => {
            showSlide(index);
            startTimer();
        });
    });

    showSlide(current);
    startTimer();
});
