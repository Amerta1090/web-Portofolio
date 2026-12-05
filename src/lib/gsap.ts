import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { duration } from "./motion";

gsap.registerPlugin(ScrollTrigger);

gsap.defaults({
  ease: "power2.out",
  duration: duration.deliberate,
});

export { gsap, ScrollTrigger };
