import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Paddock & Pitch — F1 & European Football Desk",
    short_name: "Paddock & Pitch",
    description:
      "Anti-doomscroll Formula 1 & European football sports desk with live standings, fixtures, Fabrizio Romano transfers, and in-app reading.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#080b12",
    theme_color: "#080b12",
    categories: ["sports", "news"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
