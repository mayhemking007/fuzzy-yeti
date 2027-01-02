type Release = {
  version?: string;
  date?: string;
  title: string;
  description: string;
  featuresHeading?: string;
  features?: string[];
  improvements?: string[];
  fixes?: string[];
  media?: { src: string; alt: string; width: number; height: number };
  closing?: string;
};
// Newest first. Supply an ISO date and version when published.
export const releases: Release[] = [
  {
    title: "Hello, world!",
    description:
      "The first version of Fuzzy Yeti is here. A collection of tools to make working with ebooks easier.",
    featuresHeading: "What’s included",
    features: [
      "Read EPUB and KEPUB books in your browser.",
      "Preview books at different device sizes.",
      "Edit book metadata, covers and chapters.",
      "Turn articles and your own writing into ebooks.",
      "Convert EPUB to KEPUB for Kobo.",
      "Customize your reading experience.",
      "Get started without creating an account.",
    ],
    closing: "This is just the beginning. Thanks for being here.",
  },
];
