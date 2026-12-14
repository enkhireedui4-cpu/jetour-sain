import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JETOUR — SAIN MOTORS",
    short_name: "JETOUR",
    description:
      "JETOUR-ын SUV загварууд Монголд — албан ёсны дистрибьютор SAIN MOTORS. Тест драйв захиалах, үнэ, санхүүжилт.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#E6001C",
    lang: "mn",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
