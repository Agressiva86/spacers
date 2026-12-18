import gsap from "gsap";

function splitButtonLabel(el) {
  const text = el.textContent.replace(/\s+/g, " ").trim();
  el.textContent = "";
  const frag = document.createDocumentFragment();
  [...text].forEach((ch, i) => {
    const span = document.createElement("span");
    span.style.setProperty("--i", String(i));
    if (ch === " ") {
      span.className = "char-space";
      span.innerHTML = "&nbsp;";
    } else {
      span.className = "char";
      span.textContent = ch;
    }
    frag.appendChild(span);
  });
  el.appendChild(frag);
}

export function initSiteChrome() {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  document.querySelectorAll("[data-btn-label]").forEach(splitButtonLabel);

  const cookieBanner = document.querySelector("[data-cookie-banner]");
  const COOKIE_KEY = "spacers-cookie-consent";

  const root = document.documentElement;

  function setCookieBannerVisible(visible) {
    root.classList.toggle("is-cookie-banner-visible", visible);
  }

  if (cookieBanner && !localStorage.getItem(COOKIE_KEY)) {
    cookieBanner.hidden = false;
    setCookieBannerVisible(true);
    cookieBanner.querySelectorAll("[data-cookie-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        localStorage.setItem(COOKIE_KEY, btn.getAttribute("data-cookie-choice"));
        cookieBanner.hidden = true;
        setCookieBannerVisible(false);
      });
    });
  } else {
    setCookieBannerVisible(false);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -48px 0px" }
  );

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

  initMobileNav();
}

function initMobileNav() {
  const shell = document.querySelector("[data-mobile-nav]");
  const openBtn = document.querySelector("[data-mobile-nav-open]");
  const wipe = shell?.querySelector("[data-mobile-nav-wipe]");
  const panel = shell?.querySelector("[data-mobile-nav-panel]");
  if (!shell || !openBtn || !wipe || !panel) return;

  const closeEls = shell.querySelectorAll("[data-mobile-nav-close]");
  const lines = panel.querySelectorAll(".mobile-nav-link-text, .mobile-nav-index");
  const label = openBtn.querySelector(".sr-only");
  let menuTween = null;
  let isOpen = false;

  gsap.set([wipe, panel], { xPercent: 100 });
  gsap.set(lines, { yPercent: 120 });

  function setOpen(open) {
    if (open === isOpen) return;
    isOpen = open;
    menuTween?.kill();
    shell.classList.toggle("is-open", open);
    openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      openBtn.classList.remove("is-closing");
      openBtn.classList.add("is-open");
    } else {
      if (openBtn.classList.contains("is-open")) openBtn.classList.add("is-closing");
      openBtn.classList.remove("is-open");
    }
    document.documentElement.classList.toggle("is-mobile-nav-open", open);
    if (label) label.textContent = open ? "Close menu" : "Open menu";

    if (open) {
      shell.hidden = false;
      gsap.set(lines, { yPercent: 120 });
      menuTween = gsap
        .timeline()
        .fromTo(wipe, { xPercent: 100 }, { xPercent: 0, duration: 0.55, ease: "power3.inOut" })
        .fromTo(
          panel,
          { xPercent: 100 },
          { xPercent: 0, duration: 0.72, ease: "power4.inOut" },
          0.08
        )
        .to(lines, { yPercent: 0, duration: 0.7, stagger: 0.045, ease: "power4.out" }, 0.26);
      return;
    }

    menuTween = gsap
      .timeline({
        onComplete: () => {
          shell.hidden = true;
        },
      })
      .to(lines, { yPercent: 120, duration: 0.28, stagger: 0.02, ease: "power2.in" })
      .to(panel, { xPercent: 100, duration: 0.48, ease: "power3.inOut" }, 0.08)
      .to(wipe, { xPercent: 100, duration: 0.42, ease: "power3.in" }, 0.16);
  }

  openBtn.addEventListener("click", () => setOpen(!isOpen));
  closeEls.forEach((el) => {
    el.addEventListener("click", () => {
      if (el.hasAttribute("data-nav-scroll")) {
        window.setTimeout(() => setOpen(false), 80);
        return;
      }
      setOpen(false);
    });
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen) setOpen(false);
  });
}