const intro = document.querySelector(".intro");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (intro) {
    if (prefersReducedMotion) {
        try {
            sessionStorage.setItem("mozzabot-intro-seen", "true");
        } catch (error) {
            // The destination should still load if storage is unavailable.
        }
        window.location.replace("index.html");
    } else {
        intro.addEventListener("animationend", (event) => {
            if (event.target === intro && event.animationName === "intro-exit") {
                try {
                    sessionStorage.setItem("mozzabot-intro-seen", "true");
                } catch (error) {
                    // The destination should still load if storage is unavailable.
                }
                window.location.replace("index.html");
            }
        }, { once: true });
    }
}
