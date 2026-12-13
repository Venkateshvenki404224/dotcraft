import { test, expect, type Page } from "@playwright/test";

/** A PNG "photo" of a swatch sheet: warm paper with a red box and a blue box. */
async function swatchPhoto(page: Page) {
  const url = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = 600;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "rgb(240,230,220)";
    ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = "rgb(200,40,30)";
    ctx.fillRect(100, 100, 200, 150);
    ctx.fillStyle = "rgb(30,60,180)";
    ctx.fillRect(400, 100, 200, 150);
    return c.toDataURL("image/png");
  });
  return Buffer.from(url.split(",")[1], "base64");
}

test("pen sets: start from a suggestion, read colours from a photo, and number new artworks", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // This runs against the real library, so put back whichever set was the default.
  const before: { id: string; default: boolean }[] = await (await request.get("/api/pens")).json();
  const previousDefault = before.find((s) => s.default);
  let setId: string | undefined;
  let projectId: string | undefined;
  try {
    await page.goto("/pens");
    const camel = page.getByRole("list", { name: "Suggested pens" }).getByRole("listitem").filter({ hasText: "Camel Sketch Pens 24" });
    await expect(camel.getByRole("link", { name: /Buy on Blinkit/ })).toHaveAttribute("href", "https://blinkit.com/prn/x/prid/497006");
    await camel.getByRole("button", { name: /Start/ }).click();

    await expect(page.getByRole("heading", { name: "Camel Sketch Pens 24" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Pens" }).getByRole("listitem")).toHaveCount(24);
    await expect(page.getByRole("note")).toContainText("approximate colours");
    await expect(page.getByLabel("Smallest circle")).toHaveValue("5");
    const useForNew = page.getByRole("switch", { name: "Use for new artworks" });
    if (!(await useForNew.isChecked())) await useForNew.click();

    // Read the paper, then pen 1 from the red box and pen 2 from the blue box.
    await page.getByTestId("swatch-photo-input").setInputFiles({ name: "sheet.png", mimeType: "image/png", buffer: await swatchPhoto(page) });
    const photo = page.getByLabel("Photo of your swatch sheet. Click a box to read its colour.");
    await expect(page.getByText("Click blank paper", { exact: true })).toBeVisible();
    const box = (await photo.boundingBox())!;
    const at = (x: number, y: number) => ({ position: { x: (x / 800) * box.width, y: (y / 600) * box.height } });
    await photo.click(at(700, 500));
    await expect(page.getByText("Click the box for pen 1")).toBeVisible();
    await photo.click(at(200, 175));
    await photo.click(at(500, 175));
    await expect(page.getByText("Click the box for pen 3")).toBeVisible();
    // Paper correction: 200/240, 40/230, 30/220 of full brightness.
    await expect(page.getByLabel("HEX colour of pen 1", { exact: true })).toHaveValue("#d52c23");
    await expect(page.getByLabel("HEX colour of pen 2", { exact: true })).toHaveValue("#2043d1");
    await expect(page.getByRole("note")).toHaveCount(0);

    // Names and order: rename pen 1, swap pens 1 and 2.
    await page.getByLabel("Name of pen 1", { exact: true }).fill("Cherry red");
    await page.getByRole("button", { name: "Move pen 1 down" }).click();
    await expect(page.getByLabel("Name of pen 2", { exact: true })).toHaveValue("Cherry red");
    await page.getByRole("button", { name: "Save pen set" }).click();
    await expect(page).toHaveURL(/\/pens\/[0-9a-f]{32}$/);
    setId = page.url().split("/").pop();
    await expect(page.getByRole("button", { name: "Saved" })).toBeDisabled();

    await page.getByRole("link", { name: "My pens", exact: true }).first().click();
    const card = page.getByRole("list", { name: "Pen sets" }).getByRole("listitem").filter({ hasText: "Camel Sketch Pens 24" });
    await expect(card).toContainText("Default");
    await expect(card).not.toContainText("Approximate colours");

    // New artworks use the default pens and their circle size.
    await page.goto("/library");
    await page.getByRole("button", { name: "New artwork" }).first().click();
    await expect(page.getByRole("dialog")).toContainText("“Camel Sketch Pens 24” pens");
    await page.getByRole("dialog").getByRole("button", { name: /Garden butterfly/ }).click();
    await expect(page).toHaveURL(/\/studio\//);
    projectId = page.url().split("/").pop();
    const project = await (await request.get(`/api/projects/${projectId}`)).json();
    expect(project.config).toMatchObject({ palette_mode: "custom", diameter: 5, pen_set: "Camel Sketch Pens 24", pen_set_id: setId });
    expect(project.mosaic.palette).toHaveLength(24);
    expect(project.mosaic.palette[1]).toMatchObject({ code: "2", name: "Cherry red", hex: "#d52c23" });
    expect(errors).toEqual([]);
  } finally {
    if (projectId) await request.delete(`/api/projects/${projectId}`);
    if (setId) await request.delete(`/api/pens/${setId}`);
    if (previousDefault) {
      const s = await (await request.get(`/api/pens/${previousDefault.id}`)).json();
      await request.put(`/api/pens/${previousDefault.id}`, { data: { ...s, default: true } });
    }
  }
});
