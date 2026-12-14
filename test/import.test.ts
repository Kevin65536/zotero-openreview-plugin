import { assert } from "chai";
import { config } from "../package.json";
import {
  OpenReviewApi,
  type OpenReviewPaper,
} from "../src/modules/openreviewApi";
import { OpenReviewImporter } from "../src/modules/openreviewImporter";

describe("OpenReview integration", function () {
  it("adds both import commands once", function () {
    const doc = Zotero.getMainWindow().document;
    for (const selector of [
      "#menu_FilePopup #zotero-openreview-import",
      "#zotero-collectionmenu #zotero-openreview-import-collection",
    ]) {
      const items = doc.querySelectorAll(selector);
      assert.lengthOf(items, 1);
      assert.isNotEmpty(items[0].getAttribute("label"));
    }
  });

  it("opens the import dialog from the File menu", async function () {
    const win = Zotero.getMainWindow();
    const command = win.document.getElementById("zotero-openreview-import")!;
    command.dispatchEvent(new win.Event("command"));
    for (let i = 0; i < 50; i++) {
      await Zotero.Promise.delay(50);
      const windows = Services.wm.getEnumerator(null);
      while (windows.hasMoreElements()) {
        const dialog = windows.getNext() as Window;
        if (dialog.document.getElementById("openreview-url-input")) {
          try {
            assert.exists(
              dialog.document.getElementById("openreview-collection-input"),
            );
            assert.exists(
              dialog.document.getElementById("openreview-skip-duplicates"),
            );
          } finally {
            dialog.close();
          }
          return;
        }
      }
    }
    assert.fail("Import dialog did not open");
  });

  it("imports a paper once and skips it on a second import", async function () {
    // The scaffold runs tests in a separate window from the plugin sandbox.
    const plugin = Zotero[config.addonInstance];
    Object.assign(globalThis, {
      addon: plugin,
      ztoolkit: plugin.data.ztoolkit,
    });
    const id = Zotero.Utilities.randomString(10);
    const paper: OpenReviewPaper = {
      id,
      title: `OpenReview test ${id}`,
      authors: [{ name: "Test Author" }],
      abstract: "Test abstract",
      keywords: ["test"],
      pdfUrl: "",
      venue: "Test 2026",
      venueId: "Test.cc/2026/Conference",
      year: 2026,
      forumUrl: `https://openreview.net/forum?id=${id}`,
    };
    const options = {
      url: `https://openreview.net/group?id=${paper.venueId}`,
      collectionName: paper.title,
      downloadPdfs: false,
      importReviews: false,
      acceptedCategories: [],
      paperFilter: "all",
      restrictToAcceptedCategories: false,
      skipDuplicates: true,
    };
    const fetch = OpenReviewApi.fetchVenueSubmissions;
    OpenReviewApi.fetchVenueSubmissions = async () => [paper];
    try {
      const first = await OpenReviewImporter.importFromOpenReview(options);
      assert.include(
        first,
        { imported: 1, failed: 0, skipped: 0 },
        first.errors.join("\n"),
      );
      const second = await OpenReviewImporter.importFromOpenReview(options);
      assert.include(
        second,
        { imported: 0, failed: 0, skipped: 1 },
        second.errors.join("\n"),
      );
      const collections = Zotero.Collections.getByLibrary(
        Zotero.Libraries.userLibraryID,
      ).filter((collection) => collection.name === options.collectionName);
      assert.lengthOf(collections, 1);
      assert.lengthOf(collections[0].getChildItems(), 1);
    } finally {
      OpenReviewApi.fetchVenueSubmissions = fetch;
      Reflect.deleteProperty(globalThis, "addon");
      Reflect.deleteProperty(globalThis, "ztoolkit");
    }
  });
});
