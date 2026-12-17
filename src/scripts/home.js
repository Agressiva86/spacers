import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { initSiteChrome } from "./home/site-chrome.js";
import { initScrollTriggerRefresh } from "./home/scroll-refresh.js";
import { initHero } from "./home/hero.js";
import { initWhatSlider } from "./home/what-slider.js";
import { initPortfolio } from "./home/portfolio.js";
import { initServices } from "./home/services.js";
import { initNavScroll } from "./home/nav-scroll.js";
import { initProcess } from "./home/process.js";
import { initFooter } from "./home/footer.js";
import { initPreloader } from "./home/preloader.js";

gsap.registerPlugin(ScrollTrigger);

initSiteChrome();
initScrollTriggerRefresh();

const hero = initHero();
const whatSlider = initWhatSlider(hero);
hero.connectSlider?.(whatSlider);

initPortfolio();
initServices();
initNavScroll();
initProcess();

const footer = initFooter();

initPreloader({
  playHeroScaleIn: hero.playHeroScaleIn,
  startHeroOrbit: hero.startOrbit,
  updateSlider: whatSlider.updateSlider,
  syncFooterHeight: footer.syncFooterHeight,
});