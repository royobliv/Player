import { createRoute } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { Watch } from "@/components/Watch";
import { parseWatchSearch } from "@/lib/embed";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: parseWatchSearch,
  head: () => ({
    meta: [
      { title: "Pirates of the Study — Player" },
      {
        name: "description",
        content:
          "Your personal cinema. Watch the open film collection with adaptive streaming and a cinematic pirate player.",
      },
      { property: "og:title", content: "Pirates of the Study — Player" },
      { property: "og:description", content: "Explore six demo films in your personal cinema." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { v, t } = Route.useSearch();
  return <Watch videoId={v} startAt={t} />;
}
