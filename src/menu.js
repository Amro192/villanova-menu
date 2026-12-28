import Swiper from "swiper";
import { A11y, Keyboard, Navigation, Zoom } from "swiper/modules";
import "swiper/css";
import "swiper/css/zoom";
import "./menu.css";

const tabs = [...document.querySelectorAll("nav button")];
const zoom = document.querySelector(".zoom");
const zoomText = zoom.querySelector("span");

const slider = new Swiper(".swiper", {
  modules: [A11y, Keyboard, Navigation, Zoom],
  spaceBetween: 16,
  keyboard: { enabled: true },
  navigation: { prevEl: ".previous", nextEl: ".next", addIcons: false },
  zoom: { maxRatio: 3 },
  a11y: {
    prevSlideMessage: "الصفحة السابقة",
    nextSlideMessage: "الصفحة التالية",
    firstSlideMessage: "هذه أول صفحة",
    lastSlideMessage: "هذه آخر صفحة",
    slideLabelMessage: "صفحة {{index}} من {{slidesLength}}",
  },
  on: {
    slideChange({ activeIndex }) {
      tabs.forEach((tab, index) => {
        if (index === activeIndex) tab.setAttribute("aria-current", "true");
        else tab.removeAttribute("aria-current");
      });
    },
    zoomChange(_, scale) {
      zoom.setAttribute("aria-pressed", String(scale > 1));
      zoomText.textContent = scale > 1 ? "تصغير" : "تكبير";
    },
  },
});

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    slider.zoom.out();
    slider.slideTo(index);
  });
});
zoom.addEventListener("click", () => (slider.zoom.scale > 1 ? slider.zoom.out() : slider.zoom.in(2)));
