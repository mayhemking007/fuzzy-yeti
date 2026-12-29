import { useRef, useState } from "react";
import Link from "next/link";
import { Download, X } from "lucide-react";
import { Dialog } from "./dialog";
import "./covers.css";

export function CoverPreview({
  src,
  type,
  alt,
  gray,
  replace,
  className,
}: {
  src: string;
  type: string;
  alt: string;
  gray?: boolean;
  replace?: string | (() => void);
  className?: string;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState("");
  const close = () => modal.current?.close();
  return (
    <>
      <button
        type="button"
        className={"cover-thumb " + (className ?? "")}
        aria-label="Preview cover"
        title="Preview cover"
        onClick={() => modal.current?.showModal()}
      >
        <img
          src={src}
          alt={alt}
          style={{ filter: gray ? "grayscale(1)" : undefined }}
          onLoad={({ currentTarget: img }) =>
            setSize(img.naturalWidth + " × " + img.naturalHeight + " px")
          }
        />
      </button>
      <Dialog
        ref={modal}
        aria-label="Cover preview"
        className="modal cover-view"
      >
        <div className="cover-heading">
          <h2>Cover preview</h2>
          <button aria-label="Close cover preview" onClick={close}>
            <X />
          </button>
        </div>
        <img className="cover-full" src={src} alt="Full cover artwork" />
        <p>{size}</p>
        <div className="cover-actions">
          <a
            download={type === "image/png" ? "cover.png" : "cover.jpg"}
            href={src}
            className="secondary"
          >
            <Download />
            Download cover
          </a>
          {typeof replace === "string" ? (
            <Link href={replace} onClick={close}>
              Replace cover
            </Link>
          ) : (
            replace && (
              <button
                onClick={() => {
                  close();
                  replace();
                }}
              >
                Replace cover
              </button>
            )
          )}
        </div>
      </Dialog>
    </>
  );
}
