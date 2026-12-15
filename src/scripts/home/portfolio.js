import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { bindScrollBlurReveal } from "./text-reveal.js";

export function initPortfolio() {
  const portfolioWorks = document.querySelector("[data-portfolio-works]");
  const portfolioRows = gsap.utils.toArray("[data-portfolio-row]");
  const portfolioPreview = document.querySelector("[data-portfolio-preview]");
  const portfolioView = document.querySelector("[data-portfolio-view]");
  const previewImgs = portfolioPreview
    ? gsap.utils.toArray(portfolioPreview.querySelectorAll("[data-preview-img]"))
    : [];

  if (portfolioPreview && portfolioView) {
    document.body.append(portfolioPreview, portfolioView);
  }

  function bindPortfolioPreview() {
    if (
      !portfolioWorks ||
      !portfolioPreview ||
      !portfolioView ||
      !portfolioRows.length ||
      portfolioWorks.dataset.previewBound === "true"
    ) {
      return;
    }
    portfolioWorks.dataset.previewBound = "true";

    gsap.set(portfolioPreview, {
      xPercent: -50,
      yPercent: -50,
      autoAlpha: 0,
    });
    gsap.set(portfolioView, {
      xPercent: -50,
      yPercent: -50,
      autoAlpha: 0,
      scale: 0.55,
    });

    const movePreviewX = gsap.quickTo(portfolioPreview, "x", {
      duration: 0.7,
      ease: "power3",
    });
    const movePreviewY = gsap.quickTo(portfolioPreview, "y", {
      duration: 0.7,
      ease: "power3",
    });
    const moveViewX = gsap.quickTo(portfolioView, "x", {
      duration: 0.35,
      ease: "power3",
    });
    const moveViewY = gsap.quickTo(portfolioView, "y", {
      duration: 0.35,
      ease: "power3",
    });

    let previewVisible = false;

    function showPreview(index, clientX, clientY) {
      previewImgs.forEach((img, i) => {
        img.classList.toggle("is-active", i === index);
      });

      if (!previewVisible) {
        previewVisible = true;
        movePreviewX(clientX);
        movePreviewY(clientY);
        moveViewX(clientX);
        moveViewY(clientY);
        gsap.to(portfolioPreview, {
          autoAlpha: 1,
          duration: 0.35,
          ease: "power2.out",
          overwrite: "auto",
        });
        gsap.to(portfolioView, {
          autoAlpha: 1,
          scale: 1,
          duration: 0.4,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
    }

    function hidePreview() {
      if (!previewVisible) return;
      previewVisible = false;
      portfolioWorks.classList.remove("is-hovering");
      portfolioRows.forEach((row) => row.classList.remove("is-active"));
      gsap.to(portfolioPreview, {
        autoAlpha: 0,
        duration: 0.28,
        ease: "power2.in",
        overwrite: "auto",
      });
      gsap.to(portfolioView, {
        autoAlpha: 0,
        scale: 0.55,
        duration: 0.28,
        ease: "power2.in",
        overwrite: "auto",
      });
    }

    portfolioRows.forEach((row) => {
      row.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        const index = Number(row.getAttribute("data-preview")) || 0;
        portfolioWorks.classList.add("is-hovering");
        portfolioRows.forEach((r) => r.classList.remove("is-active"));
        row.classList.add("is-active");
        showPreview(index, e.clientX, e.clientY);
      });
    });

    portfolioWorks.addEventListener("pointermove", (e) => {
      if (!previewVisible) return;
      movePreviewX(e.clientX);
      movePreviewY(e.clientY);
      moveViewX(e.clientX);
      moveViewY(e.clientY);
    });

    portfolioWorks.addEventListener("pointerleave", hidePreview);
  }

  bindPortfolioPreview();

  const portfolioFooter = document.querySelector("[data-portfolio-footer]");
  if (portfolioFooter) {
    gsap.fromTo(
      portfolioFooter.children,
      { y: 24 },
      {
        y: 0,
        duration: 0.8,
        stagger: 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: portfolioFooter,
          start: "top 92%",
          once: true,
        },
      }
    );
  }

  gsap.utils.toArray("[data-portfolio-title]").forEach((el) => {
    bindScrollBlurReveal(el);
  });
}