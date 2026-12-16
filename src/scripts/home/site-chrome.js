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
}