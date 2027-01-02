import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "دفتر مطالعه | دانشگاه علوم پزشکی قم",
    short_name: "دفتر مطالعه",
    description:
      "پلتفرم هوشمند مطالعه، جزوات محافظت‌شده، فلش‌کارت SM-2 و جمع‌بندی شب امتحان دانشگاه علوم پزشکی قم.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    dir: "rtl",
    lang: "fa",
    background_color: "#F6F4EF",
    theme_color: "#0F3D31",
    icons: [
      {
        src: "/media/majors/medical.webp",
        sizes: "512x512",
        type: "image/webp",
      },
    ],
  };
}
