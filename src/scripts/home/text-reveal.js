import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export const TEXT_REVEAL = {
  blur: 12,
  scale: 1.08,
  duration: 0.8,
  stagger: 0.045,
  ease: "power3.out",
};

export function blurRevealStagger() {
  return {
    each: TEXT_REVEAL.stagger,
    from: "start",
  };
}

export function setBlurHidden(units) {
  if (!units.length) return;
  gsap.set(units, {
    autoAlpha: 0,
    scale: TEXT_REVEAL.scale,
    filter: `blur(${TEXT_REVEAL.blur}px)`,
    force3D: true,
  });
}

export function setBlurVisible(units) {
  if (!units.length) return;
  gsap.set(units, {
    autoAlpha: 1,
    scale: 1,
    filter: "blur(0px)",
    force3D: true,
  });
  clearBlurWillChange(units);
}

export function clearBlurWillChange(units) {
  if (!units.length) return;
  gsap.set(units, { clearProps: "filter,willChange" });
}

export function blurRevealTimeline(units, options = {}) {
  const hidden = {
    autoAlpha: 0,
    scale: TEXT_REVEAL.scale,
    filter: `blur(${TEXT_REVEAL.blur}px)`,
  };
  setBlurHidden(units);
  const tl = gsap.timeline({
    paused: true,
    delay: options.delay || 0,
  });
  tl.fromTo(units, hidden, {
    autoAlpha: 1,
    scale: 1,
    filter: "blur(0px)",
    duration: options.duration || TEXT_REVEAL.duration,
    stagger: options.stagger || blurRevealStagger(),
    ease: TEXT_REVEAL.ease,
    immediateRender: false,
    force3D: true,
    onComplete: () => setBlurVisible(units),
  });
  return tl;
}

export function splitLinesToChars(el, lines) {
  if (!el) return [];
  el.setAttribute("aria-label", lines.join(" "));
  el.textContent = "";
  const chars = [];

  lines.forEach((lineText) => {
    const line = document.createElement("span");
    line.className = "line";
    const words = lineText.split(" ");

    words.forEach((word, wi) => {
      const wordSpan = document.createElement("span");
      wordSpan.className = "word";

      for (const ch of word) {
        const span = document.createElement("span");
        span.className = "char blur-text-unit";
        span.textContent = ch;
        span.setAttribute("aria-hidden", "true");
        wordSpan.appendChild(span);
        chars.push(span);
      }

      line.appendChild(wordSpan);

      if (wi < words.length - 1) {
        const space = document.createElement("span");
        space.className = "char-space";
        space.innerHTML = "&nbsp;";
        space.setAttribute("aria-hidden", "true");
        wordSpan.appendChild(space);
      }
    });

    el.appendChild(line);
  });

  return chars;
}

export function splitPlainToChars(el) {
  const text = el.textContent.replace(/\s+/g, " ").trim();
  return splitLinesToChars(el, [text]);
}

export function splitWrapToChars(el, unitClass = "char blur-text-unit") {
  if (!el) return [];
  const text = (el.getAttribute("aria-label") || el.textContent || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return [];
  el.setAttribute("aria-label", text);
  el.textContent = "";
  const chars = [];
  const words = text.split(" ");

  words.forEach((word, wi) => {
    const wordSpan = document.createElement("span");
    wordSpan.className = "word";

    for (const ch of word) {
      const span = document.createElement("span");
      span.className = unitClass;
      span.textContent = ch;
      span.setAttribute("aria-hidden", "true");
      wordSpan.appendChild(span);
      chars.push(span);
    }

    if (wi < words.length - 1) {
      const space = document.createElement("span");
      space.className = "char-space";
      space.innerHTML = "&nbsp;";
      space.setAttribute("aria-hidden", "true");
      wordSpan.appendChild(space);
    }

    el.appendChild(wordSpan);
  });

  return chars;
}

export function bindScrollBlurReveal(titleEl, options = {}) {
  const chars = options.lines
    ? splitLinesToChars(titleEl, options.lines)
    : splitPlainToChars(titleEl);
  if (!chars.length) return;

  const tl = blurRevealTimeline(chars, {
    stagger:
      options.stagger || {
        each: TEXT_REVEAL.stagger,
        from: "start",
      },
  });

  function show() {
    setBlurHidden(chars);
    tl.restart();
  }

  function hide() {
    tl.pause(0);
    setBlurHidden(chars);
  }

  function finish() {
    tl.pause();
    setBlurVisible(chars);
  }

  const st = ScrollTrigger.create({
    trigger: options.trigger || titleEl,
    start: options.start || "top 90%",
    end: "bottom top",
    onEnter: show,
    onEnterBack: show,
    onLeave: finish,
    onLeaveBack: hide,
  });

  requestAnimationFrame(() => {
    const probe = options.trigger || titleEl;
    const rect = probe.getBoundingClientRect();
    if (st.isActive || (rect.top < window.innerHeight * 0.92 && rect.bottom > 0)) {
      show();
    } else if (rect.bottom < window.innerHeight * 0.12) {
      finish();
    } else {
      hide();
    }
  });
}