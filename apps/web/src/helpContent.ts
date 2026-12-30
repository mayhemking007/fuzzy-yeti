export const categories = {
  reading: "Reading & preview",
  editing: "Editing & creating",
  converting: "Converting books",
  privacy: "Privacy & files",
};
export type Category = keyof typeof categories;
export type Question = {
  id: string;
  category: Category;
  question: string;
  answer: string;
  keywords?: string;
  related?: string;
};
export const questions: Question[] = [
  {
    id: "open",
    category: "reading",
    question: "How do I open an EPUB or KEPUB?",
    answer:
      "Choose File on Home or drop a DRM-free book into the upload area. Select Read to open it. To try the reader without a file, open the sample book.",
    keywords: "start upload sample",
    related: "epub-reader",
  },
  {
    id: "preferences",
    category: "reading",
    question: "How do I change the text size or switch to scrolling?",
    answer:
      "Open Aa in the reader to adjust type, line spacing and margins or switch between pages and scrolling. Set reading defaults in Settings. Reader appearance is independent of the workshop theme.",
    keywords: "font preferences pagination dark mode",
    related: "settings",
  },
  {
    id: "preview",
    category: "reading",
    question: "Why does Device Preview look different from my device?",
    answer:
      "Choose a device and orientation to estimate how a page or cover will fit. Screen contrast, fonts and firmware vary. Preview settings only change the simulation. Check the downloaded book on the actual device.",
    keywords: "kindle kobo tablet mobile",
    related: "ebook-preview",
  },
  {
    id: "drm",
    category: "reading",
    question: "Can I open DRM-protected books?",
    answer:
      "No. Fuzzy Yeti cannot remove digital rights management or unlock an encrypted book. Use a DRM-free edition you have permission to read.",
    keywords: "locked protection",
  },
  {
    id: "failed",
    category: "reading",
    question: "Why can’t I open my EPUB file?",
    answer:
      "Check that the download finished and the file is a reflowable EPUB or KEPUB. Damaged archives, unsupported layouts, protected content or large unpacked resources can prevent opening even below the file limit.",
    keywords: "invalid broken fixed layout error",
  },
  {
    id: "metadata",
    category: "editing",
    question: "How do I edit a title or author?",
    answer:
      "Open Edit Book Metadata and update the details. This changes the library record. The title printed inside a chapter stays as written.",
    keywords: "language description",
    related: "edit-epub-metadata",
  },
  {
    id: "cover",
    category: "editing",
    question: "Which cover image formats are supported?",
    answer:
      "Choose a static JPEG or PNG up to 10 MiB and 25 megapixels, with neither side exceeding 8,192 pixels. Review the cover before exporting.",
    keywords: "jpg replace artwork",
    related: "change-epub-cover",
  },
  {
    id: "chapters",
    category: "editing",
    question: "Can I rename or reorder chapters?",
    answer:
      "Manage Book Chapters lets you change navigation labels, move chapters and remove sections when the structure allows it. A label change leaves the heading in the chapter text intact.",
    keywords: "delete contents",
    related: "manage-epub-chapters",
  },
  {
    id: "save",
    category: "editing",
    question: "How do I save my edited book?",
    answer:
      "Export the edited copy and keep the downloaded file. Your original stays unchanged. Reopen the copy to check your changes before leaving the tab.",
    keywords: "download changes",
  },
  {
    id: "create",
    category: "editing",
    question: "Can I create an EPUB from scratch?",
    answer:
      "Yes. Choose Start writing in Create New EPUB, add your chapters and book details, then preview and export the EPUB.",
    keywords: "manuscript writer",
    related: "text-to-epub",
  },
  {
    id: "import",
    category: "editing",
    question: "Why can’t I import an article from a URL?",
    answer:
      "Public URL import sends the address to the server to retrieve the page. Sign-in requirements, paywalls, site restrictions and pages that depend on scripts can prevent extraction. Try pasting material you have permission to use.",
    keywords: "website web link",
    related: "article-to-epub",
  },
  {
    id: "paste",
    category: "editing",
    question: "Can I paste an article manually?",
    answer:
      "Yes. Paste text directly into Article to EPUB. Review formatting and images, enter the book details and export. Pasted text stays in your browser.",
    keywords: "clipboard offline",
    related: "article-to-epub",
  },
  {
    id: "format",
    category: "converting",
    question: "What’s the difference between EPUB and KEPUB?",
    answer:
      "EPUB is a widely supported ebook format. KEPUB adds Kobo-specific markup. Keep an EPUB copy for other readers.",
    keywords: "extension compatibility",
  },
  {
    id: "kobo",
    category: "converting",
    question: "Which format should I use on my Kobo?",
    answer:
      "Kobo devices can read EPUB. Try KEPUB for Kobo’s reading features. Behaviour varies with the book and the device software.",
    keywords: "ereader firmware",
    related: "kepub-reader",
  },
  {
    id: "convert",
    category: "converting",
    question: "How do I convert and download a book for Kobo?",
    answer:
      "Start with a supported DRM-free EPUB. Choose Convert to KEPUB, then download the .kepub.epub file. Keep both extensions when copying it to your Kobo. An existing KEPUB does not need conversion.",
    keywords: "sideload transfer",
    related: "epub-to-kepub",
  },
  {
    id: "stored",
    category: "privacy",
    question: "Where are my books saved?",
    answer:
      "An open book stays in the current tab’s memory. Download a copy to keep it. Saved reading preferences or progress do not contain the book itself.",
    keywords: "storage local library",
  },
  {
    id: "upload",
    category: "privacy",
    question: "Are my books uploaded to a server?",
    answer:
      "No. Reading, editing and conversion run locally. Public article imports use a server, and submitting Contact or Feedback sends the fields you enter.",
    keywords: "security files",
    related: "privacy",
  },
  {
    id: "limits",
    category: "privacy",
    question: "What book formats and file sizes are supported?",
    answer:
      "Open DRM-free, reflowable EPUB and KEPUB files up to 32 MiB each. For conversion, start with EPUB. PDF and MOBI are not supported.",
    keywords: "maximum file size limit megabytes",
  },
  {
    id: "recover",
    category: "privacy",
    question:
      "Can I recover an unsaved draft after refreshing or closing the tab?",
    answer:
      "No. Reloading or closing clears the active book and writing draft. Download your work first. You can switch tools within the same tab without reloading.",
    keywords: "lost refresh recovery autosave",
  },
  {
    id: "duplicate",
    category: "privacy",
    question: "Why is my book missing in a duplicate tab?",
    answer:
      "Duplicating a tab starts an empty workspace. Read Book and Device Preview deliberately open a separate tab with a local snapshot. Return to the original tab to export unsaved changes or choose the saved file in the new tab.",
    keywords: "window session",
  },
  {
    id: "search",
    category: "privacy",
    question: "Can I search without sending my query?",
    answer:
      "Yes. Both searches run locally. Global search keeps recent searches used to open tools or pages. Help searches stay out of that history.",
    keywords: "keyboard shortcut",
  },
  {
    id: "analytics",
    category: "privacy",
    question: "How do I change my analytics choice?",
    answer:
      "Open Settings, then Privacy and local data. Product analytics is optional. If you allow it, PostHog (US) receives limited usage and error events linked by a random browser ID for up to 180 days. Turn it off to remove that ID and stop future reports. Your books and messages are excluded.",
    keywords: "consent measurement tracking",
    related: "settings",
  },
  {
    id: "free",
    category: "privacy",
    question: "Is Fuzzy Yeti free? Do I need an account?",
    answer:
      "All tools are free to use without an account. Supporting the workshop is optional.",
    keywords: "price login cost",
    related: "support",
  },
  {
    id: "report",
    category: "privacy",
    question: "How do I report a problem or suggest a feature?",
    answer:
      "Use Feedback for bugs and suggestions. Use Contact for personal notes. Cloudflare Turnstile checks for spam. Resend sends messages to my inbox, where they may be retained. Your name and email are optional, except for a required partnership reply address. Ebook processing stays separate. If sending fails, use direct email or copy your note. Leave private book text out of messages.",
    keywords: "email retention",
    related: "feedback",
  },
];
