import { useEffect, useRef, useState, type ReactNode } from "react";
import { raster, type Book } from "@fuzzy-yeti/epub-core";
import { ImageOff } from "lucide-react";
import { viewport, fit } from "./presets";
import type { View } from "./session";

function Cover({ book }: { book: Book }) {
  const [url, setUrl] = useState<string>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (!book.cover) return;
    const bytes = book.files.get(book.cover),
      type = book.resources.get(book.cover);
    if (!bytes || !type || !raster(bytes, type)) {
      fail(true);
      return;
    }
    const src = URL.createObjectURL(new Blob([bytes], { type }));
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [book]);
  if (!book.cover || failed)
    return (
      <div className="no-cover" role="status">
        <ImageOff />
        <strong>
          {book.cover ? "Cover unavailable" : "No embedded cover"}
        </strong>
        <p>
          {book.cover
            ? "Only supported local JPEG and PNG covers can be shown."
            : "This book has no declared cover image."}
        </p>
      </div>
    );
  return url ? (
    <img
      className="preview-art"
      src={url}
      alt={"Cover of " + book.title}
      onError={() => fail(true)}
    />
  ) : null;
}

export function DeviceFrame({
  book,
  view,
  surface,
}: {
  book: Book;
  view: View;
  surface: ReactNode;
}) {
  const { device, landscape, grayscale, zoom, cover } = view;
  const { width, height } = viewport(device, landscape);
  const bezel = { Kobo: 26, Kindle: 32, Mobile: 11, Tablet: 23, Desktop: 16 }[
    device.category
  ];
  const outerWidth = width + 2 * bezel,
    outerHeight = height + 2 * bezel;
  const stage = useRef<HTMLDivElement>(null);
  const [space, resize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = stage.current!;
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scale =
    zoom * fit(outerWidth, outerHeight, space.width - 36, space.height - 42);
  return (
    <div className="stage" ref={stage}>
      <div className="panning">
        <div
          className="bounds"
          style={{ width: outerWidth * scale, height: outerHeight * scale }}
        >
          <div
            className="device"
            data-device={device.category}
            style={{
              width: outerWidth,
              height: outerHeight,
              padding: bezel,
              transform: "scale(" + scale + ")",
            }}
          >
            <div
              className="glass"
              style={{
                width,
                height,
                filter: grayscale ? "grayscale(1)" : "none",
              }}
            >
              <div
                className="preview-text"
                inert={cover}
                style={{ visibility: cover ? "hidden" : "visible" }}
              >
                {surface}
              </div>
              {cover && <Cover book={book} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
