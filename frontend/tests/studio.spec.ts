import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs/promises";

const isPdf = async (path: string | null) => (await fs.readFile(path!)).subarray(0, 4).toString() === "%PDF";
const progress = (page: Page) => page.getByTestId("colouring-progress");
const summary = (page: Page) => page.getByTestId("palette-summary");

test("complete lighthouse workflow: previews, colouring, settings, exports and book", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const project = await (
    await request.post("/api/generate", { data: { name: `Browser test lighthouse ${Date.now()}`, image_id: "lighthouse" } })
  ).json();
  const id = project.id;
  const second = await (await request.post(`/api/projects/${id}/duplicate`)).json();
  let bookId: string | undefined;
  try {
    await page.goto(`/studio/${id}`);
    await expect(page.getByTestId("artwork-canvas")).toBeVisible();
    await expect(summary(page)).toContainText("4,400 circles");
    await page.screenshot({ path: "../tmp/studio-completed.png" });

    for (const view of ["Original", "Simplified", "Colouring sheet", "Dot artwork"]) {
      await page.getByRole("tab", { name: view, exact: true }).click();
      await expect(page.getByRole("tab", { name: view, exact: true })).toHaveAttribute("aria-selected", "true");
    }
    await page.getByRole("tab", { name: "Colouring sheet", exact: true }).click();
    await page.screenshot({ path: "../tmp/studio-template.png" });

    // Colour on screen: a wrong colour is ignored, the right one fills, undo and redo work per stroke.
    await page.getByRole("button", { name: "Colour it in" }).click();
    const selected = project.mosaic.palette.find((c: { count: number }) => c.count > 0).index;
    const target = project.mosaic.circles.find((d: { colour: number }) => d.colour === selected);
    const wrong = project.mosaic.circles.find((d: { colour: number }) => d.colour !== selected);
    const rect = (await page.getByTestId("artwork-canvas").boundingBox())!;
    const point = (d: { x: number; y: number }) => ({
      x: rect.x + (d.x / project.mosaic.width) * rect.width,
      y: rect.y + (d.y / project.mosaic.height) * rect.height,
    });
    await page.mouse.click(point(wrong).x, point(wrong).y);
    await expect(progress(page)).toHaveText("0 of 4,400 circles coloured");
    await page.mouse.click(point(target).x, point(target).y);
    await expect(progress(page)).toHaveText("1 of 4,400 circles coloured");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(progress(page)).toHaveText("0 of 4,400 circles coloured");
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    await expect(progress(page)).toHaveText("1 of 4,400 circles coloured");
    await expect
      .poll(async () => (await (await request.get(`/api/projects/${id}`)).json()).progress.length)
      .toBe(1);

    // Progress survives repeated reloads (a second reload once lost it), and the address opens the same artwork.
    for (let i = 0; i < 2; i++) {
      await page.reload();
      await page.getByRole("button", { name: "Colour it in" }).click();
      await expect(progress(page)).toHaveText("1 of 4,400 circles coloured");
      await page.waitForTimeout(800); // past the 500 ms database save
    }
    expect((await (await request.get(`/api/projects/${id}`)).json()).progress).toHaveLength(1);
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    await expect(page.getByTestId("zoom-value")).toHaveText("125%");
    await page.getByRole("button", { name: "Fit to screen" }).click();
    await expect(page.getByTestId("zoom-value")).toHaveText("100%");

    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.screenshot({ path: "../tmp/studio-dark.png" });
    await page.getByRole("button", { name: "Light theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    // Change a setting and regenerate.
    await page.getByRole("button", { name: "Stop colouring" }).click();
    await page.getByRole("radio", { name: "White", exact: true }).click();
    await expect(page.getByRole("region", { name: "Unapplied changes" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Export" })).toBeDisabled();
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(page.getByRole("region", { name: "Unapplied changes" })).toHaveCount(0);
    await expect(summary(page)).toContainText("4,400 circles");

    // Export the colouring sheet PDF.
    await page.getByRole("button", { name: "Export" }).click();
    await expect(page.getByRole("dialog", { name: "Export" })).toBeVisible();
    const sheet = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PDF" }).click();
    const dl = await sheet;
    expect(dl.suggestedFilename()).toMatch(/^browser-test-lighthouse-\d+-colouring-sheet\.pdf$/);
    expect(await isPdf(await dl.path())).toBe(true);
    await page.getByRole("radio", { name: /Image/ }).click();
    const png = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PNG" }).click();
    expect((await png).suggestedFilename()).toMatch(/-completed-300dpi\.png$/);
    await page.keyboard.press("Escape");

    // Build a book with repeated and reordered pages.
    await page.getByRole("link", { name: "Books", exact: true }).click();
    await expect(page).toHaveURL(/\/books$/);
    await page.getByLabel("Book title").fill("Browser workflow book");
    await page.getByRole("button", { name: "Add artworks" }).click();
    const dialog = page.getByRole("dialog", { name: "Add artworks" });
    for (const name of [project.name, second.name, project.name, second.name, project.name])
      await dialog.getByRole("button", { name: `Add ${name}`, exact: true }).click();
    await dialog.getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: "Move artwork 2 up" }).click();
    await expect(page.getByTestId("book-page-count")).toHaveText(String(2 + 5 + 5 + 5));
    await page.getByRole("button", { name: "Save book" }).click();
    await expect(page).toHaveURL(/\/books\/[a-f0-9]+$/);
    const saved = (await (await request.get("/api/books")).json()).find(
      (b: { name: string }) => b.name === "Browser workflow book",
    );
    bookId = saved.id;
    expect(saved.project_ids).toEqual([second.id, id, id, second.id, id]);
    const bookPdf = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export book PDF" }).click();
    expect(await isPdf(await (await bookPdf).path())).toBe(true);

    await page.getByRole("tab", { name: "Print cost" }).click();
    await expect(page.getByTestId("cost-estimate")).toContainText("₹");
    await page.getByRole("button", { name: "Save figures" }).click();
    await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
    await page.screenshot({ path: "../tmp/studio-book-costs.png", fullPage: true });

    // A reload on a client-side route keeps working.
    await page.reload();
    await expect(page.getByLabel("Book title")).toHaveValue("Browser workflow book");
    expect(errors).toEqual([]);
  } finally {
    if (bookId) await request.delete(`/api/books/${bookId}`);
    await request.delete(`/api/projects/${second.id}`);
    await request.delete(`/api/projects/${id}`);
  }
});

test("sample library, upload and responsive studio", async ({ page, request }) => {
  const before = new Set((await (await request.get("/api/projects")).json()).map((p: { id: string }) => p.id));
  try {
    await page.goto("/library");
    await page.getByRole("button", { name: "New artwork" }).first().click();
    const dialog = page.getByRole("dialog", { name: "New artwork" });
    await expect(dialog.getByRole("listitem")).toHaveCount(10);
    await dialog.getByRole("button", { name: "Garden butterfly" }).click();
    await expect(page).toHaveURL(/\/studio\/[a-f0-9]+$/);
    await expect(page.getByTestId("artwork-name")).toContainText("Garden butterfly");

    await page.getByRole("button", { name: "Use another picture" }).click();
    await page.getByTestId("upload-input").setInputFiles("../samples/flowers.png");
    await expect(page.getByTestId("artwork-name")).toContainText("flowers");

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId("artwork-canvas")).toBeVisible();
    await page.getByRole("button", { name: "Colour key" }).click();
    await expect(summary(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("dialog", { name: "Artwork settings" })).toBeVisible();
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: "../tmp/studio-mobile.png" });
  } finally {
    for (const p of await (await request.get("/api/projects")).json())
      if (!before.has(p.id)) await request.delete(`/api/projects/${p.id}`);
  }
});

test("API documentation runs without internet requests", async ({ page }) => {
  const external: string[] = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
      external.push(url.href);
      await route.abort();
    } else await route.continue();
  });
  await page.goto("http://127.0.0.1:8765/docs");
  await expect(page.getByRole("heading", { name: /DotCraft local colouring studio/ })).toBeVisible();
  await expect(page.locator(".opblock").first()).toBeVisible();
  expect(external).toEqual([]);
});

test("the studio makes no internet requests", async ({ page }) => {
  const external: string[] = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
      external.push(url.href);
      await route.abort();
    } else await route.continue();
  });
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Your artworks" })).toBeVisible();
  expect(external).toEqual([]);
});

test("two millimetre controls resize codes and apply the photo preset", async ({ page, request }) => {
  const p = await (
    await request.post("/api/generate", {
      data: { name: "2mm controls test", image_id: "lighthouse", config: { diameter: 5, code_size: 5 } },
    })
  ).json();
  try {
    await page.goto(`/studio/${p.id}`);
    await expect(page.getByTestId("artwork-name")).toContainText("2mm controls test");
    await page.getByRole("button", { name: "Colours and codes" }).click();
    await page.getByLabel("Circle diameter", { exact: true }).fill("2");
    await expect(page.getByLabel("Code size", { exact: true })).toHaveValue("3.5");
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(summary(page)).toContainText("4,400 circles");

    await page.getByLabel("Preset").click();
    await page.getByRole("option", { name: "Photo detail: 2 mm, 24 colours" }).click();
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(summary(page)).toContainText("5,642 circles");

    await page.getByRole("button", { name: "Image adjustments" }).click();
    await page.getByLabel("Image fitting").click();
    await page.getByRole("option", { name: "Show the whole picture" }).click();
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(page.getByRole("region", { name: "Unapplied changes" })).toHaveCount(0);
    const updated = await (await request.get(`/api/projects/${p.id}`)).json();
    expect(updated.config.fit).toBe("contain");
    expect(updated.config.diameter).toBe(2);
    expect(updated.config.code_size).toBe(3);
  } finally {
    await request.delete(`/api/projects/${p.id}`);
  }
});
