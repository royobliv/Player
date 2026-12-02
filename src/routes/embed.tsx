import { createRoute } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { Embed } from "@/components/Embed";
import { parseEmbedSearch } from "@/lib/embed";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/embed",
  validateSearch: parseEmbedSearch,
  head: () => ({
    meta: [
      { title: "Embed — Pirates of the Study Player" },
      {
        name: "description",
        content: "A fullscreen-ready, reusable Pirates of the Study video player for your website.",
      },
      { property: "og:title", content: "Embed — Pirates of the Study Player" },
      { property: "og:description", content: "A cinematic video player for your website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EmbedPage,
});
function EmbedPage() {
  return <Embed options={Route.useSearch()} />;
}
