import { useState } from "react";
import { FilmSlate } from "@phosphor-icons/react";

export function VideoThumbnail({
  src,
  title,
  className = "",
  eager = false,
}: {
  src?: string | undefined;
  title: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`thumbnail-fallback relative aspect-video w-full overflow-hidden bg-surface-elevated ${className}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={title}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-elevated to-brown/70">
          <FilmSlate className="h-8 w-8 text-peach opacity-80" weight="duotone" />
        </div>
      )}
    </div>
  );
}
