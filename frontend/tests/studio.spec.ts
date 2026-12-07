import { test, expect } from "@playwright/test";
import fs from "node:fs/promises";

test("complete lighthouse workflow: previews, colouring, settings, exports and book", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await request.post("/api/generate", {
    data: { name: "Browser test lighthouse", image_id: "lighthouse" },
  });
  expect(res.ok()).toBeTruthy();
  let project = await res.json();
  const id = project.id;
  const second = await (
    await request.post(`/api/projects/${id}/duplicate`)
  ).json();
  let bookId: string | undefined;
  try {
    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible();
    // Explicitly open our test project, leaving the user's demo unchanged.
    await page.getByRole("button", { name: "Projects", exact: true }).click();
    await page
      .locator(".project-open")
      .filter({ hasText: "Browser test lighthouse" })
      .first()
      .click();
    await expect(page.locator(".palette-total")).toContainText("4,400");
    await page.screenshot({
      path: "../tmp/studio-completed.png",
      fullPage: true,
    });
    for (const mode of [
      "Original",
      "Quantized",
      "Colouring sheet",
      "Dot artwork",
    ]) {
      await page.getByRole("button", { name: mode, exact: true }).click();
      await expect(page.locator("canvas")).toBeVisible();
    }
    await page
      .getByRole("button", { name: "Colouring sheet", exact: true })
      .click();
    await page.screenshot({
      path: "../tmp/studio-template.png",
      fullPage: true,
    });
    await page.getByRole("button", { name: "Try colouring" }).click();
    // The most recently duplicated project may have been opened; both share geometry.
    const openedName = await page.locator(".project-name").innerText();
    const openedId = openedName.includes("copy") ? second.id : id;
    project = await (await request.get(`/api/projects/${openedId}`)).json();
    const selectedColour = project.mosaic.palette.find(
      (c: { count: number }) => c.count > 0,
    ).index;
    const target = project.mosaic.circles.find(
      (d: { colour: number }) => d.colour === selectedColour,
    );
    const wrong = project.mosaic.circles.find(
      (d: { colour: number }) => d.colour !== selectedColour,
    );
    const rect = (await page.locator("canvas").boundingBox())!;
    const point = (d: { x: number; y: number }) => ({
      x: rect.x + (d.x / project.mosaic.width) * rect.width,
      y: rect.y + (d.y / project.mosaic.height) * rect.height,
    });
    await page.mouse.click(point(wrong).x, point(wrong).y);
    await expect(page.getByText(/0 of 4400 circles coloured/)).toBeVisible();
    await page.mouse.click(point(target).x, point(target).y);
    await expect(page.getByText(/1 of 4400 circles coloured/)).toBeVisible();
    await page.getByRole("button", { name: "Undo colouring" }).click();
    await expect(page.getByText(/0 of 4400 circles coloured/)).toBeVisible();
    await page.getByRole("button", { name: "Redo colouring" }).click();
    await expect(page.getByText(/1 of 4400 circles coloured/)).toBeVisible();
    await expect
      .poll(async () => {
        const p = await (await request.get(`/api/projects/${openedId}`)).json();
        return p.progress.length;
      })
      .toBe(1);
    await page.reload();
    await page.getByRole("button", { name: "Try colouring" }).click();
    await expect(page.getByText(/1 of 4400 circles coloured/)).toBeVisible();
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    await expect(page.locator(".zoom-value")).toHaveText("125%");
    await page.getByRole("button", { name: "Fit artwork" }).click();
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.screenshot({ path: "../tmp/studio-dark.png", fullPage: true });
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await page.getByRole("button", { name: "Leave colouring mode" }).click();
    await page.getByRole("button", { name: "White", exact: true }).click();
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(page.locator(".apply-bar")).toHaveCount(0);
    await expect(page.locator(".palette-total")).toContainText("4,400");
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const dlPromise = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "PDF Colouring sheet", exact: false })
      .click();
    const dl = await dlPromise;
    const path = await dl.path();
    expect((await fs.readFile(path!)).subarray(0, 4).toString()).toBe("%PDF");
    await page.getByRole("button", { name: "Close dialog" }).click();
    await page
      .getByRole("button", { name: "Book builder", exact: true })
      .click();
    await page.getByLabel("Book title").fill("Browser workflow book");
    const add = page.getByLabel("Add artwork");
    await add.selectOption(id);
    await add.selectOption(second.id);
    await add.selectOption(id);
    await add.selectOption(second.id);
    await add.selectOption(id);
    await page.getByRole("button", { name: "Move page 2 up" }).click();
    await page.getByRole("button", { name: "Save book", exact: true }).click();
    await expect
      .poll(async () => {
        const books = await (await request.get("/api/books")).json();
        return books.some(
          (b: { name: string }) => b.name === "Browser workflow book",
        );
      })
      .toBe(true);
    const books = await (await request.get("/api/books")).json();
    const saved = books.find(
      (b: { name: string }) => b.name === "Browser workflow book",
    );
    bookId = saved.id;
    expect(saved.project_ids).toEqual([second.id, id, id, second.id, id]);
    const bookDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export colouring book" }).click();
    expect(
      (await fs.readFile((await (await bookDownload).path())!))
        .subarray(0, 4)
        .toString(),
    ).toBe("%PDF");
    await page
      .getByRole("button", { name: "Production cost", exact: true })
      .click();
    await expect(page.locator(".big-price")).toContainText("₹");
    await page.getByRole("button", { name: "Save assumptions" }).click();
    await expect(
      page.getByRole("button", { name: "Assumptions saved" }),
    ).toBeVisible();
    await page.screenshot({
      path: "../tmp/studio-book-costs.png",
      fullPage: true,
    });
    expect(errors).toEqual([]);
  } finally {
    if (bookId) await request.delete(`/api/books/${bookId}`);
    await request.delete(`/api/projects/${second.id}`);
    await request.delete(`/api/projects/${id}`);
  }
});

test("sample library, upload and responsive canvas", async ({
  page,
  request,
}) => {
  const all = await (await request.get("/api/projects")).json();
  const before = new Set(all.map((p: { id: string }) => p.id));
  try {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Sample library", exact: true })
      .click();
    await expect(page.locator(".sample-card")).toHaveCount(10);
    await page
      .locator(".sample-card")
      .filter({ hasText: "Garden butterfly" })
      .click();
    await expect(page.locator(".project-name")).toContainText(
      "Garden butterfly",
    );
    await page
      .locator(".settings input[type=file]")
      .setInputFiles("../samples/flowers.png");
    await expect(page.locator(".project-name")).toContainText("flowers");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.locator(".inspector")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: "../tmp/studio-mobile.png", fullPage: true });
  } finally {
    const after = await (await request.get("/api/projects")).json();
    for (const p of after)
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
  await expect(
    page.getByRole("heading", { name: /DotCraft local colouring studio/ }),
  ).toBeVisible();
  await expect(page.locator(".opblock").first()).toBeVisible();
  expect(external).toEqual([]);
});

test("two millimetre controls resize codes and apply the photo preset", async ({
  page,
  request,
}) => {
  const response = await request.post("/api/generate", {
    data: {
      name: "2mm controls test",
      image_id: "lighthouse",
      config: { diameter: 5, code_size: 5 },
    },
  });
  const p = await response.json();
  try {
    await page.goto("/");
    await expect(page.locator(".project-name")).toContainText(
      "2mm controls test",
    );
    await page.getByLabel("Circle diameter", { exact: true }).fill("2");
    await expect(page.getByLabel("Code size", { exact: true })).toHaveValue(
      "3.5",
    );
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(page.locator(".palette-total")).toContainText("4,400");
    await page.getByLabel("Difficulty preset").selectOption("2,24");
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(page.locator(".palette-total")).toContainText("5,642");
    await page.getByText("Image adjustments", { exact: true }).click();
    await page.getByLabel("Image fitting").selectOption("contain");
    await page.getByRole("button", { name: "Apply changes" }).click();
    await expect(page.locator(".apply-bar")).toHaveCount(0);
    const updated = await (await request.get(`/api/projects/${p.id}`)).json();
    expect(updated.config.fit).toBe("contain");
    expect(updated.config.diameter).toBe(2);
    expect(updated.config.code_size).toBe(3);
  } finally {
    await request.delete(`/api/projects/${p.id}`);
  }
});
