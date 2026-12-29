import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { tools, type Tool } from "./catalogue";
import { Showcase } from "./Showcase";
import "./guide.css";

type GuideContent = {
  title: string;
  caption: string;
  steps: [string, string][];
  faq: (readonly [string, string])[];
};
const original = [
  "Will my original file change?",
  "No. Export copy downloads a separate book. Keep the original and check your edits in the new file.",
] as const;
const local = [
  "Is my book uploaded?",
  "No. Your book stays in this browser tab. Refreshing or closing the tab clears the open book.",
] as const;
const draft = [
  "Will my draft survive a refresh?",
  "No. Your draft lives in this tab only. Export your work before refreshing or closing it.",
] as const;
const guides: Record<Tool["id"], GuideContent> = {
  "epub-reader": {
    title: "Make yourself comfortable.",
    caption: "",
    steps: [
      [
        "Choose a book",
        "Drop in a DRM-free, reflowable EPUB or KEPUB, or try the sample.",
      ],
      [
        "Set the page",
        "Open typography settings to change the font, margins and line spacing. Pick a reading theme.",
      ],
      [
        "Find your place",
        "Jump to a chapter in Contents. Turn pages with the arrows or switch to scrolling.",
      ],
    ],
    faq: [
      [
        "Can I resume reading later?",
        "Reopen the same file in this browser. If saved progress is available, the reader can restore your place. The file itself is not saved.",
      ],
      local,
      [
        "Which EPUB files can I read?",
        "Choose a DRM-free, reflowable book up to 32 MiB. Fixed layouts and protected books are not supported.",
      ],
    ],
  },
  "kepub-reader": {
    title: "A little closer to Kobo.",
    caption:
      "Check a converted book before transferring it. Open a chapter, adjust the type and see how the text flows in your browser. Page breaks and fonts can differ on a Kobo.",
    steps: [
      [
        "Open a Kobo edition",
        "Select a DRM-free .kepub or .kepub.epub file. The shared EPUB sample also opens in this reader.",
      ],
      [
        "Check navigation",
        "Use Contents to jump between sections and check chapter openings.",
      ],
      [
        "Try a different layout",
        "Adjust the font and spacing, then check the final edition on your Kobo.",
      ],
    ],
    faq: [
      [
        "What is KEPUB?",
        "KEPUB is Kobo’s variant of EPUB. It adds markup that Kobo uses to track positions in the text.",
      ],
      [
        "Will this look exactly like my Kobo?",
        "No. Your browser lays out the book independently of Kobo’s software.",
      ],
      [
        "Can I open a .kepub.epub file?",
        "Yes. Keep the full filename and open the file directly. The same 32 MiB limit applies.",
      ],
    ],
  },
  "ebook-preview": {
    title: "One book. Many screens.",
    caption:
      "Compare the same passage across screen sizes and orientations. These layouts approximate the available space. Device software, fonts and page breaks can differ.",
    steps: [
      ["Open your book", "Choose an EPUB or KEPUB, or preview the sample."],
      [
        "Pick a screen",
        "Select a device and model. Switch between portrait and landscape to compare line lengths.",
      ],
      [
        "Inspect the details",
        "Adjust typography for the text, then switch to Cover and try grayscale.",
      ],
    ],
    faq: [
      [
        "Is this an exact device emulator?",
        "No. The preview uses a browser viewport, not the device’s hardware or firmware.",
      ],
      [
        "Does previewing modify my book?",
        "No. Preview settings affect only the simulation.",
      ],
      [
        "Can I check a cover in grayscale?",
        "Yes. Choose Cover and enable Grayscale to check the title contrast. The artwork stays in colour.",
      ],
    ],
  },
  "edit-epub-metadata": {
    title: "Every book has a story.",
    caption:
      "Turn a rough file label into a library entry you can recognize by title, author and language.",
    steps: [
      [
        "Inspect the record",
        "Open your book and compare the current details with the title page.",
      ],
      [
        "Correct the fields",
        "Enter the title and author, set the language code and add a description.",
      ],
      [
        "Save a copy",
        "Review the live preview, then select Export copy and reopen the download.",
      ],
    ],
    faq: [
      [
        "Does this change the title page?",
        "No. These fields update the library record. Text inside chapters stays as written.",
      ],
      original,
      [
        "Can I edit KEPUB metadata?",
        "Yes, for supported DRM-free KEPUB books. Export a copy to keep the changes.",
      ],
    ],
  },
  "change-epub-cover": {
    title: "A new look for your book.",
    caption:
      "Compare a simple title treatment with an illustrated jacket and a small grayscale thumbnail. Look for a title that still stands out on a library shelf.",
    steps: [
      [
        "Inspect the artwork",
        "Open the book and select its cover to see the full image.",
      ],
      [
        "Choose a new look",
        "Upload artwork, generate a cover from a template or remove the current cover.",
      ],
      [
        "Check and export",
        "Review the thumbnail and grayscale preview, then choose Export copy.",
      ],
    ],
    faq: [
      [
        "Which image formats can I use?",
        "Use a JPEG or PNG up to 10 MiB, 25 megapixels and 8,192 pixels per side.",
      ],
      [
        "Why preview in grayscale?",
        "Colours with similar brightness can blend together on monochrome screens. Check that the title is still readable.",
      ],
      original,
    ],
  },
  "manage-epub-chapters": {
    title: "Put your story in order.",
    caption:
      "Rename sections, move chapters into reading order and remove unwanted entries where the book structure allows it.",
    steps: [
      [
        "Review the order",
        "Open the book and compare its chapter list with the intended reading order.",
      ],
      [
        "Arrange chapters",
        "Edit a label, use the arrows to move a chapter or remove an unwanted section.",
      ],
      [
        "Check the contents",
        "Preview the result, export a separate copy and test the chapter links.",
      ],
    ],
    faq: [
      [
        "Why might a chapter edit be blocked?",
        "Complex navigation or shared resources can make a change unsafe. Follow the warning and keep the original.",
      ],
      [
        "Will the table of contents change?",
        "Supported edits update the book’s navigation and reading order. A chapter label is separate from the printed heading in the text.",
      ],
      original,
    ],
  },
  "article-to-epub": {
    title: "From the web to your bookshelf.",
    caption:
      "Keep supported headings and formatting as you edit. Review images and source details before making a portable copy.",
    steps: [
      [
        "Bring in an article",
        "Import a public URL through our server or paste formatted text locally. Only use material you have permission to use.",
      ],
      [
        "Review the text",
        "Continue to the editor. Check headings, links and images, then replace or omit missing images.",
      ],
      [
        "Finish the book",
        "Add the title, author and cover. Preview the book and export your EPUB.",
      ],
    ],
    faq: [
      [
        "What if the import fails?",
        "Some pages need scripts or restrict access. Import cannot bypass paywalls. Paste text you have permission to use instead.",
      ],
      [
        "Can I paste formatted text?",
        "Yes. Paste directly into the editor. Formatting depends on what the source copies to the clipboard.",
      ],
      [
        "Is my article uploaded?",
        "Pasted text, edits and book creation stay on this device. An explicit URL import sends the address to our server to fetch the public page.",
      ],
      draft,
    ],
  },
  "text-to-epub": {
    title: "Every book begins with a word.",
    caption:
      "Build a manuscript one chapter at a time, then check the finished book before downloading it.",
    steps: [
      [
        "Start a chapter",
        "Choose Start writing. Name the chapter, write or paste text and format it with the toolbar.",
      ],
      [
        "Build the manuscript",
        "Add images and chapters. Reorder chapters in the chapter list.",
      ],
      [
        "Design the cover",
        "Fill in Book details, then generate a cover or upload your own artwork.",
      ],
      [
        "Export a copy",
        "Preview the book. Export EPUB or convert to KEPUB and download the result.",
      ],
    ],
    faq: [
      [
        "How large can a draft be?",
        "Allow up to 30 images and 20 MiB of image data including the cover. Split large or complex manuscripts into smaller books.",
      ],
      ["Do drafts save automatically?", draft[1]],
      [
        "Can I add images and multiple chapters?",
        "Yes. Insert images with the formatting toolbar and use Add chapter to expand the book.",
      ],
      [
        "Which formats can I export?",
        "Download EPUB directly or use Convert to KEPUB for a Kobo edition. Download each format separately.",
      ],
    ],
  },
  "epub-to-kepub": {
    title: "Ready for your Kobo.",
    caption:
      "Prepare a separate Kobo edition in your browser. The original EPUB stays unchanged. Check the converted book on your reader before relying on it.",
    steps: [
      ["Select an EPUB", "Start with a supported DRM-free EPUB up to 32 MiB."],
      [
        "Run conversion",
        "Choose Convert to KEPUB and wait for the browser to check the result.",
      ],
      [
        "Keep the Kobo edition",
        "Download the .kepub.epub file and check the contents and chapter breaks on your Kobo.",
      ],
    ],
    faq: [
      [
        "How does KEPUB differ from EPUB?",
        "KEPUB adds Kobo-specific markup to EPUB content. Device behaviour varies by book and software version.",
      ],
      [
        "Can I convert a DRM-protected book?",
        "No. Conversion only supports DRM-free EPUB files.",
      ],
      local,
      [
        "How do I transfer the copy to Kobo?",
        "Connect your Kobo by USB and allow file transfer. Copy the downloaded file to the device without changing its .kepub.epub ending, then safely eject.",
      ],
    ],
  },
};
export function Guide({ id }: { id: Tool["id"] }) {
  const { title, caption, steps, faq } = guides[id];
  const tool = tools.find((t) => t.id === id)!;
  return (
    <section className="guide" aria-label="Tool guide">
      <section>
        <h2>{title}</h2>
        {caption && <p>{caption}</p>}
        <Showcase id={id} />
      </section>
      <section>
        <h2>How it works</h2>
        <ol className="instructions">
          {steps.map(([name, body]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>Frequently asked questions</h2>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <nav aria-label="Related tools">
        <h2>Related tools</h2>
        <div>
          {tool.related.map((next) => {
            const t = tools.find((x) => x.id === next)!;
            return (
              <Link key={next} prefetch={false} href={t.route}>
                <t.Icon />
                <div>
                  <strong>{t.title}</strong>
                  <p>{t.detail}</p>
                </div>
                <ArrowUpRight />
              </Link>
            );
          })}
        </div>
      </nav>
    </section>
  );
}
