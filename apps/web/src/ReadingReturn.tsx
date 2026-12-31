import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, FolderOpen } from "lucide-react";
import { useContext } from "react";
import { Workspace } from "./shell";
import { workspaceUrl } from "./workflowNavigation";

export function ReadingReturn({
  converted,
  creator,
  edited,
}: {
  converted: boolean;
  creator?: string;
  edited: boolean;
}) {
  const path = usePathname();
  const { book } = useContext(Workspace);
  const preview = path.includes("ebook-preview");
  const tool = preview
    ? "Device Preview"
    : path.includes("kepub")
      ? "KEPUB Reader"
      : "EPUB Reader";
  const destination = converted
    ? workspaceUrl("epub-to-kepub", book?.source)
    : creator
      ? workspaceUrl(creator)
      : edited
        ? workspaceUrl("edit-epub-metadata", book?.source)
        : path;
  const label = converted
    ? "Back to converter"
    : creator
      ? "Return to writing"
      : edited
        ? "Return to edits"
        : book?.readingTab
          ? "Close reading tab"
          : "Back to " + tool;
  const caption = converted
    ? "Converter"
    : creator
      ? "Write"
      : edited
        ? "Editor"
        : book?.readingTab
          ? "Close"
          : preview
            ? "Preview"
            : "Reader";
  return (
    <span className="reading-return">
      <Link
        href={destination}
        title={label}
        aria-label={label}
        prefetch={false}
        onClick={
          book?.readingTab
            ? (e) => {
                e.preventDefault();
                window.close();
              }
            : undefined
        }
      >
        <ArrowLeft />
        <span>{caption}</span>
      </Link>
      {(destination !== path || book?.readingTab) && (
        <Link
          href={path}
          title={tool}
          aria-label={"Open " + tool + " landing page"}
        >
          <FolderOpen />
          <span>{preview ? "Preview" : "Reader"}</span>
        </Link>
      )}
    </span>
  );
}
