import { expect, it } from "vitest";
import { workspaceUrl } from "../../src/workflowNavigation";
it("builds workspace paths with only known workflow parameters", () => {
  expect(workspaceUrl("/article-to-epub/?url=private")).toBe(
    "/article-to-epub/?view=editor",
  );
  expect(
    workspaceUrl("/ebook-preview/?converted=1&name=private", "sample"),
  ).toBe("/ebook-preview/?view=preview&session=sample&converted=1");
  expect(workspaceUrl("kepub-reader", "upload")).toBe(
    "/kepub-reader/?view=reader&session=upload",
  );
  expect(workspaceUrl("epub-to-kepub", "generated")).toBe(
    "/epub-to-kepub/?view=converter&session=generated",
  );
});
