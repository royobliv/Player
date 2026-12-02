<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Keep TanStack Start routes at `/` and `/embed`, with presentation outside route files to separate metadata from player integration.
- Keep the reusable player in `src/components/player`, browser-safe hooks in `src/hooks` and utilities in `src/lib`; the player must not depend on the router or backend.
- Accept embed commands only from window.parent and the referrer origin on the `pots-player` channel with validated values, preventing unrelated frames from controlling playback.
- Preserve supplied film URLs and disclose upstream failures; label alternate clips rather than silently substituting unrelated films.
- Size optional player controls with the player's container queries rather than viewport breakpoints, so sidebar and embedded players cannot overflow; reserve separate center and bottom control zones.
