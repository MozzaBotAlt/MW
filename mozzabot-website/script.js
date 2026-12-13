const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

const showcase = document.querySelector(".showcase-viewport");
const showcaseStage = document.querySelector(".showcase-stage");
const slides = Array.from(document.querySelectorAll(".showcase-slide"));
const pagination = Array.from(document.querySelectorAll(".carousel-dot"));
const slideStatus = document.querySelector(".carousel-status");
const carouselButtons = document.querySelectorAll("[data-carousel-direction]");

if (
  showcase &&
  slides.length &&
  pagination.length === slides.length &&
  slideStatus
) {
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
      behavior: prefersReducedMotion ? "auto" : "smooth",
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

  showcase.addEventListener(
    "scroll",
    () => {
      if (scrollFrame) {
        window.cancelAnimationFrame(scrollFrame);
      }
      scrollFrame = window.requestAnimationFrame(() => {
        const nearestIndex = slides.reduce((nearest, slide, index) => {
          const currentDistance = Math.abs(
            slide.offsetLeft - showcase.scrollLeft,
          );
          const nearestDistance = Math.abs(
            slides[nearest].offsetLeft - showcase.scrollLeft,
          );
          return currentDistance < nearestDistance ? index : nearest;
        }, 0);
        setActiveSlide(nearestIndex);
        scrollFrame = 0;
      });
    },
    { passive: true },
  );

  if (!prefersReducedMotion && showcaseStage) {
    window.setInterval(() => {
      if (
        document.hidden ||
        showcaseStage.matches(":hover") ||
        showcaseStage.contains(document.activeElement)
      ) {
        return;
      }
      goToSlide(activeSlide + 1);
    }, 5000);
  }
}

const socialGrid = document.querySelector(".social-grid");
const socialStatus = document.querySelector("#social-status");
const socialPostsApi = "https://gapim.onrender.com/api/social-posts";
const socialImageFallback = "/social-fallback.svg";
const fallbackSocialPosts = [
  {
    id: "fallback-product-update",
    label: "Product update",
    alt: "MozzaBot product update from Instagram",
    permalink: "https://www.instagram.com/mozzabot_official/p/DX3zzBiFOFv/",
  },
  {
    id: "fallback-behind-the-build",
    label: "Behind the build",
    alt: "Behind the build at MozzaBot",
    permalink: "https://www.instagram.com/mozzabot_official/p/DZAjHZLlAjf/",
  },
  {
    id: "fallback-community",
    label: "Community",
    alt: "MozzaBot community update from Instagram",
    permalink: "https://www.instagram.com/mozzabot_official/p/DWk61xvlDnE/",
  },
];

const safeInstagramPermalink = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      (url.hostname === "instagram.com" || url.hostname === "www.instagram.com")
      ? url.href
      : null;
  } catch (error) {
    return null;
  }
};

const safeCachedImageUrl = (value) => {
  if (typeof value !== "string") {
    return socialImageFallback;
  }
  if (value === socialImageFallback) {
    return socialImageFallback;
  }

  try {
    const url = new URL(value, socialPostsApi);
    return url.protocol === "https:" &&
      url.origin === new URL(socialPostsApi).origin
      ? url.href
      : socialImageFallback;
  } catch (error) {
    return socialImageFallback;
  }
};

const renderSocialPosts = (posts) => {
  if (!socialGrid) {
    return;
  }

  const cards = posts
    .map((post, index) => {
      const permalink = safeInstagramPermalink(post.permalink);
      if (
        typeof post.id !== "string" ||
        !permalink ||
        typeof post.label !== "string" ||
        typeof post.alt !== "string"
      ) {
        return null;
      }

      const card = document.createElement("a");
      card.className =
        index === 0 ? "social-card social-card-main" : "social-card";
      card.dataset.postId = post.id;
      card.href = permalink;
      card.target = "_blank";
      card.rel = "noopener noreferrer";
      card.setAttribute("aria-label", `View ${post.label} on Instagram`);

      const image = document.createElement("img");
      image.crossOrigin = "anonymous";
      image.src = safeCachedImageUrl(post.imageUrl);
      image.alt = post.alt;
      image.loading = "lazy";
      image.addEventListener(
        "error",
        () => {
          if (!image.src.endsWith(socialImageFallback)) {
            image.src = socialImageFallback;
          }
        },
        { once: true },
      );

      const label = document.createElement("span");
      label.textContent = `${post.label} ↗`;

      card.append(image, label);
      return card;
    })
    .filter(Boolean);

  if (cards.length === 0) {
    throw new Error(
      "The social-posts response did not contain usable Instagram posts.",
    );
  }

  socialGrid.replaceChildren(...cards);
};

if (socialGrid) {
  renderSocialPosts(
    fallbackSocialPosts.map((post) => ({
      ...post,
      imageUrl: socialImageFallback,
    })),
  );

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);

  fetch(socialPostsApi, {
    headers: { Accept: "application/json" },
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`GAPIM returned HTTP ${response.status}.`);
      }
      return response.json();
    })
    .then((posts) => {
      if (!Array.isArray(posts)) {
        throw new Error("GAPIM returned an invalid social-posts response.");
      }
      renderSocialPosts(posts);
      if (socialStatus) {
        socialStatus.hidden = true;
      }
    })
    .catch((error) => {
      console.error(
        "Could not load live MozzaBot social posts; showing fallback links.",
        error,
      );
      if (socialStatus) {
        socialStatus.textContent =
          "Live studio posts are temporarily unavailable. Showing saved links.";
      }
    })
    .finally(() => window.clearTimeout(timeout));
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .catch((err) =>
        console.error("Service Worker registration failed:", err),
      );
  });
}

window.addEventListener("offline", () => {
  document.body.dataset.status = "offline";
  // Show a small "You are offline — viewing cached version" banner
});

window.addEventListener("online", () => {
  delete document.body.dataset.status;
  // Hide banner or refresh dynamic data
});

navigator.serviceWorker.register("/sw.js").then((reg) => {
  reg.addEventListener("updatefound", () => {
    const newWorker = reg.installing;
    newWorker.addEventListener("statechange", () => {
      if (
        newWorker.state === "installed" &&
        navigator.serviceWorker.controller
      ) {
        // Show a toast: "Update available — click to reload"
        window.location.reload();
      }
    });
  });
});