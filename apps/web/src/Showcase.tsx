import {
  ArrowRight,
  ArrowUpDown,
  PenLine,
  Trash2,
  BookOpen,
  Monitor,
  FileText,
  Maximize,
  Layers,
  Image,
  Download,
  Globe,
  Italic,
  Bold,
  AlignLeft,
} from "lucide-react";
import type { Tool } from "./catalogue";

function Page() {
  return (
    <div className="mini-leaf">
      <strong>The Quiet Peak</strong>Every morning the mountain sent a shadow
      down to the village. It crossed the lake first, then the school.
    </div>
  );
}
function Device({ name }: { name: string }) {
  return (
    <figure>
      <div className={"sim sim-" + name}>
        <Page />
      </div>
      <figcaption>{name}</figcaption>
    </figure>
  );
}
function Jacket() {
  return <div className="cover">The Quiet Peak</div>;
}
function Reading() {
  return (
    <div className="reading-triptych">
      <figure>
        <div className="atmosphere" aria-hidden="true">
          <Page />
          <Page />
          <Page />
        </div>
        <figcaption>
          <h3>Your reading atmosphere</h3>
          <p>
            Switch between paper, sepia and dark without changing the workshop
            theme.
          </p>
        </figcaption>
      </figure>
      <figure>
        <div className="type-comparison" aria-hidden="true">
          <Page />
          <Page />
        </div>
        <figcaption>
          <h3>Read your way</h3>
          <p>
            Choose a typeface, open up the margins or give each line more room.
          </p>
        </figcaption>
      </figure>
      <figure>
        <div className="immersive-proof" aria-hidden="true">
          <div>
            <header>
              <BookOpen /> <Maximize />
            </header>
            <Page />
          </div>
          <ArrowRight />
          <Page />
        </div>
        <figcaption>
          <h3>Just you and the book</h3>
          <p>
            Go fullscreen to tuck the toolbar away and keep the page in focus.
          </p>
        </figcaption>
      </figure>
    </div>
  );
}
function Records() {
  return (
    <>
      {["Before", "After"].map((name, i) => (
        <figure key={name}>
          <figcaption>{name}</figcaption>
          <div className="book-record">
            {i ? <Jacket /> : <BookOpen />}
            <div>
              <strong>{i ? "The Quiet Peak" : "quiet_peak_FINAL"}</strong>
              <span>{i ? "Fuzzy Yeti" : "Unknown author"}</span>
              <small>{i ? "English" : "Language missing"}</small>
              <span>{i ? "A short mountain story." : "No description"}</span>
            </div>
          </div>
        </figure>
      ))}
    </>
  );
}
function Chapters() {
  return (
    <>
      {[
        ["The ascent", "The village", "Notes"],
        ["The village", "Above the clouds"],
      ].map((names, i) => (
        <figure key={i}>
          <figcaption>{i ? "Revised order" : "Original order"}</figcaption>
          <ol>
            {names.map((name, j) => (
              <li key={name}>
                <span>0{j + 1}</span>
                {name}
                {!i &&
                  [
                    <PenLine key="rename" />,
                    <ArrowUpDown key="move" />,
                    <Trash2 key="remove" />,
                  ][j]}
              </li>
            ))}
          </ol>
        </figure>
      ))}
    </>
  );
}
function Example({ id }: { id: Tool["id"] }) {
  switch (id) {
    case "kepub-reader":
      return (
        <>
          <Device name="Kobo" />
          <div className="kepub-note">
            <b>KEPUB</b>
            <strong>The Quiet Peak</strong>Kobo’s version of EPUB adds reading
            position markers to the text. Inspect your .kepub.epub copy here
            before moving it to your reader.
          </div>
        </>
      );
    case "ebook-preview":
      return ["Kobo", "Kindle", "Mobile", "Tablet", "Desktop"].map((name) => (
        <Device key={name} name={name} />
      ));
    case "edit-epub-metadata":
      return <Records />;
    case "change-epub-cover":
      return (
        <>
          <figure>
            <div className="plain-jacket">
              The Quiet Peak<small>Fuzzy Yeti</small>
            </div>
            <figcaption>Original</figcaption>
          </figure>
          <ArrowRight />
          <figure>
            <Jacket />
            <figcaption>New artwork</figcaption>
          </figure>
          <figure>
            <Jacket />
            <figcaption>Grayscale</figcaption>
          </figure>
        </>
      );
    case "manage-epub-chapters":
      return <Chapters />;
    case "article-to-epub":
      return (
        <>
          <figure>
            <div className="web-proof">
              <header>
                <Globe /> journal
              </header>
              <Page />
            </div>
            <figcaption>URL or paste</figcaption>
          </figure>
          <ArrowRight />
          <figure>
            <div className="web-proof">
              <header>
                <Bold />
                <Italic />
                <AlignLeft />
              </header>
              <Page />
            </div>
            <figcaption>Edited text</figcaption>
          </figure>
          <ArrowRight />
          <figure>
            <Jacket />
            <figcaption>EPUB</figcaption>
          </figure>
        </>
      );
    case "text-to-epub":
      return [PenLine, Layers, Image, BookOpen, Download].map((Icon, i) => (
        <figure key={i}>
          <Icon />
          <figcaption>
            {["Write", "Organize", "Design", "Preview", "Export"][i]}
          </figcaption>
        </figure>
      ));
    case "epub-to-kepub":
      return (
        <>
          <figure>
            <FileText />
            <figcaption>EPUB</figcaption>
          </figure>
          <ArrowRight />
          <figure>
            <Monitor />
            <figcaption>Local conversion</figcaption>
          </figure>
          <ArrowRight />
          <figure>
            <Jacket />
            <figcaption>KEPUB</figcaption>
          </figure>
          <Device name="Kobo" />
        </>
      );
  }
}
export function Showcase({ id }: { id: Tool["id"] }) {
  return (
    <div className="tool-proof">
      {id === "epub-reader" ? (
        <Reading />
      ) : (
        <div aria-hidden="true" className={"proof-stage proof-" + id}>
          <Example id={id} />
        </div>
      )}
    </div>
  );
}
