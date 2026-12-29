export const toolNames = {
  "epub-reader": "EPUB Reader",
  "kepub-reader": "KEPUB Reader",
  "ebook-preview": "Device Preview",
  "edit-epub-metadata": "Edit Book Metadata",
  "change-epub-cover": "Change Book Cover",
  "manage-epub-chapters": "Manage Book Chapters",
  "article-to-epub": "Article to EPUB",
  "text-to-epub": "Create New EPUB",
  "epub-to-kepub": "EPUB to KEPUB",
} as const;
export const categories = [
  "hello",
  "bug",
  "feature",
  "feedback",
  "partnership",
] as const;
export type Category = (typeof categories)[number];
export function hasTool(category: Category) {
  return category !== "hello" && category !== "partnership";
}
export function formatNote(note: {
  category: Category;
  tool?: string;
  name?: string;
  email?: string;
  message: string;
  timestamp?: string;
}) {
  const { category, name, email, message, timestamp } = note;
  const label = category.charAt(0).toUpperCase() + category.slice(1);
  const tool =
    note.tool && Object.hasOwn(toolNames, note.tool)
      ? toolNames[note.tool as keyof typeof toolNames]
      : undefined;
  return {
    subject: "[Fuzzy Yeti · " + label + "]" + (tool ? " " + tool : ""),
    text:
      [
        "Category: " + label,
        tool && "Tool: " + tool,
        name && "Name: " + name,
        email && "Email: " + email,
        timestamp && "Submitted: " + timestamp,
      ]
        .filter(Boolean)
        .join("\n") +
      "\n\n" +
      message,
  };
}
