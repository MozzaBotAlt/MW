const intro = document.querySelector(".intro");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (intro && !prefersReducedMotion) {
    document.documentElement.classList.add("intro-active");
    const removeIntro = () => {
        intro.remove();
        document.documentElement.classList.remove("intro-active");
    };

    intro.addEventListener("animationend", (event) => {
        if (event.target === intro) {
            removeIntro();
        }
    }, { once: true });
    window.setTimeout(removeIntro, 1800);
}

const showcase = document.querySelector(".showcase-viewport");
const showcaseStage = document.querySelector(".showcase-stage");
const slides = Array.from(document.querySelectorAll(".showcase-slide"));
const pagination = Array.from(document.querySelectorAll(".carousel-dot"));
const slideStatus = document.querySelector(".carousel-status");
const carouselButtons = document.querySelectorAll("[data-carousel-direction]");

if (showcase && slides.length && pagination.length === slides.length && slideStatus) {
    let activeSlide = 0;
    let scrollFrame = 0;

    const setActiveSlide = (index) => {
        activeSlide = index;
        pagination.forEach((dot, dotIndex) => {
            dot.setAttribute("aria-pressed", String(dotIndex === index));
        });
        slideStatus.textContent = `${String(index + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    };

    const goToSlide = (index) => {
        const nextIndex = (index + slides.length) % slides.length;
        showcase.scrollTo({
            left: slides[nextIndex].offsetLeft,
            behavior: prefersReducedMotion ? "auto" : "smooth"
        });
        setActiveSlide(nextIndex);
    };

    carouselButtons.forEach((button) => {
        button.addEventListener("click", () => {
            goToSlide(activeSlide + Number(button.dataset.carouselDirection));
        });
    });

    pagination.forEach((dot, index) => {
        dot.addEventListener("click", () => goToSlide(index));
    });

    showcase.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            goToSlide(activeSlide + (event.key === "ArrowRight" ? 1 : -1));
        }
    });

    showcase.addEventListener("scroll", () => {
        if (scrollFrame) {
            window.cancelAnimationFrame(scrollFrame);
        }
        scrollFrame = window.requestAnimationFrame(() => {
            const nearestIndex = slides.reduce((nearest, slide, index) => {
                const currentDistance = Math.abs(slide.offsetLeft - showcase.scrollLeft);
                const nearestDistance = Math.abs(slides[nearest].offsetLeft - showcase.scrollLeft);
                return currentDistance < nearestDistance ? index : nearest;
            }, 0);
            setActiveSlide(nearestIndex);
            scrollFrame = 0;
        });
    }, { passive: true });

    if (!prefersReducedMotion && showcaseStage) {
        window.setInterval(() => {
            if (document.hidden || showcaseStage.matches(":hover") || showcaseStage.contains(document.activeElement)) {
                return;
            }
            goToSlide(activeSlide + 1);
        }, 5000);
    }
}
