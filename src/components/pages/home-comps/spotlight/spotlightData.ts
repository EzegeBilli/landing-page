import type { SpotlightPerson } from "../../../../types";
import cadetPhoto from "../../../../assets/images/spotlight/cadet-of-the-month.jpg";

// Update these each month. Leave a field out rather than guessing: empty fields are hidden.
export const SPOTLIGHTS: Record<"Alumnus" | "Cadet", SpotlightPerson> = {
  Alumnus: {
    type: "Alumnus",
    slug: "alumnus-of-the-month",
    month: "December 2026",
    comingSoon: true,
  },
  Cadet: {
    type: "Cadet",
    slug: "cadet-of-the-month",
    month: "December 2026",
    name: "Akinsodi Oluwanifemi Glory",
    role: "Deputy Chief Gunnery Instructor (DCGI)",
    discipline: "Civil Engineering",
    photo: cadetPhoto,
    photoAlt: "Akinsodi Oluwanifemi Glory in white Nigeria Maritime University dress uniform",
    achievement:
      "Akinsodi Oluwanifemi Glory is an ambitious, disciplined, and purpose-driven young woman, a Civil Engineering enthusiast, entrepreneur, and founder of Niffy Fashion Houxe. She is passionate about leadership, excellence, personal development, and making a positive impact. She believes in hard work, continuous growth, and turning her vision into reality.",
    story: `Akinsodi Oluwanifemi Glory popularly known as NIFFY is a passionate, ambitious, and purpose-driven young woman with a strong sense of responsibility, leadership, and excellence. She is a Civil Engineering professional in the making, an entrepreneur, and the founder of Niffy Fashion Houxe, a fashion brand committed to quality, creativity, and elegance.

She is also actively involved in leadership and regimental activities, serving as Deputy Chief Gunnery Instructor (DCGI) in a paramilitary setting. She values discipline, professionalism, teamwork, personal growth, and service to humanity.

Niffy is a woman of vision who believes in continuous learning, taking up challenges, and making meaningful contributions wherever she finds herself. Her goal is to keep growing, breaking barriers, and becoming a positive influence in her generation.`,
  },
};

/** Honorees that have a full page, by slug. */
export const spotlightBySlug = (slug: string) =>
  Object.values(SPOTLIGHTS).find((person) => person.slug === slug && !person.comingSoon);
