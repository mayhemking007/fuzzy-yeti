type Release = {
  version?: string;
  date?: string;
  title: string;
  description: string;
  features?: string[];
  improvements?: string[];
  fixes?: string[];
  media?: { src: string; alt: string; width: number; height: number };
  closing?: string;
};
// Newest first. Supply an ISO date and version when published.
export const releases: Release[] = [
  {
    title: "Welcome to the workshop.",
    description:
      "The first version of Fuzzy Yeti brings together a collection of tools for people who love books.",
    features: [
      "Read EPUB and KEPUB books with your preferred type, spacing and reading mode.",
      "Preview pages and covers at different device sizes.",
      "Edit book details, change covers and organize chapters.",
      "Turn an article into an EPUB or write a new book from scratch.",
      "Convert EPUB to KEPUB for Kobo.",
      "Work with local book files in your browser, in a light or dark workshop.",
      "Find tools and pages with Ctrl K or ⌘ K.",
    ],
    closing: "This is just the beginning. Thanks for being here.",
  },
];
