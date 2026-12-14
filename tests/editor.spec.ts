import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/#releases");
  await page.getByRole("button", { name: "New release" }).click();
});

test("requires a title, requires a scheduled date and protects unsaved work", async ({ page }) => {
  const editor = page.getByRole("dialog", { name: "New release" });
  const title = editor.getByLabel("Release title");
  const create = editor.getByRole("button", { name: "Create release" });
  await title.fill("   ");
  await create.click();
  await expect(title).toBeFocused();
  await title.fill("Out of Season");
  await editor.getByLabel("Status").selectOption("Scheduled");
  await create.click();
  await expect(editor.getByLabel("Planned date")).toBeFocused();
  await editor.getByRole("button", { name: "Cancel" }).click();
  const discard = page.getByRole("dialog", { name: "Discard changes?" });
  await discard.getByRole("button", { name: "Keep editing" }).click();
  await expect(title).toHaveValue("Out of Season");
  await page.keyboard.press("Escape");
  await discard.getByRole("button", { name: "Discard" }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByText("Out of Season", { exact: true })).toHaveCount(0);
});

test("saves artwork and release details, supports review and confirms deletion", async ({ page }) => {
  const editor = page.getByRole("dialog", { name: "New release" });
  await editor.getByLabel("Release title").fill("Dawn Chorus");
  await editor.getByLabel("Content type").selectOption("Song");
  await editor.getByRole("button", { name: "Change artwork" }).click();
  const gallery = page.getByRole("dialog", { name: "Cover artwork" });
  await gallery.getByRole("button", { name: "blue hour" }).click();
  await expect(editor.getByRole("img")).toHaveAttribute("src", "/art/blue-hour.webp");
  await editor.getByRole("button", { name: "Change artwork" }).click();
  const pending = page.waitForEvent("filechooser");
  await gallery.getByRole("button", { name: "Upload artwork" }).click();
  const file = await pending;
  await file.setFiles({ name: "broken.png", mimeType: "image/png", buffer: Buffer.from("broken") });
  await expect(gallery.getByRole("alert")).toBeVisible();
  await gallery.locator('input[type="file"]').setInputFiles("public/art/bloom.webp");
  await expect(editor.getByRole("img")).toHaveAttribute("src", /^data:image\/jpeg;base64,/);
  await editor.getByLabel("Final audio master").check();
  await expect(editor.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "20");
  await editor.getByRole("button", { name: "Spotify" }).click();
  await editor.getByLabel("Description").fill("A recording from the forest floor.");
  await editor.getByLabel("Hashtags").fill("ambient, #Birds #ambient");
  await editor.getByLabel("Status").selectOption("Ready");
  const create = editor.getByRole("button", { name: "Create release" });
  await create.click();
  const warning = page.getByRole("dialog", { name: "Mark as ready?" });
  await expect(warning.getByText("Album artwork")).toBeVisible();
  await warning.getByRole("button", { name: "Review tasks" }).click();
  await create.click();
  await warning.getByRole("button", { name: "Save anyway" }).click();
  await expect(editor).toHaveCount(0);
  await page.reload();

  const card = page.getByText("Dawn Chorus", { exact: true });
  await card.click();
  const saved = page.getByRole("dialog", { name: "Release details" });
  await expect(saved.getByRole("img")).toHaveAttribute("src", /^data:image\/jpeg;base64,/);
  await expect(saved.getByLabel("Hashtags")).toHaveValue("#ambient #Birds");
  await expect(saved.getByLabel("Final audio master")).toBeChecked();
  await expect(saved.getByLabel("Status")).toHaveValue("Ready");
  await expect(saved.getByRole("button", { name: "Spotify" })).toHaveAttribute("aria-pressed", "true");
  const remove = saved.getByRole("button", { name: "Delete release" });
  const confirmation = page.getByRole("dialog", { name: "Delete release?" });
  await remove.click();
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await expect(saved).toBeVisible();
  await remove.click();
  await confirmation.getByRole("button", { name: "Delete release" }).click();
  await expect(saved).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Afterlight", { exact: true })).toBeVisible();
  await expect(card).toHaveCount(0);
});

test("keeps long titles, dates and checklists usable on a small screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  const editor = page.getByRole("dialog", { name: "New release" });
  await editor.getByLabel("Release title").fill("A".repeat(100));
  await editor.getByLabel("Status").selectOption("Published");
  await editor.getByLabel("Trailer", { exact: true }).check();
  await editor.getByLabel("Content type").selectOption("Song");
  await expect(editor.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await editor.getByLabel("Content type").selectOption("Short Film");
  await expect(editor.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "17");
  const body = editor.locator(".editor-body");
  expect(await body.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0);
  await editor.getByRole("button", { name: "Create release" }).click();
  await expect(page.getByRole("dialog", { name: "Mark as published?" })).toBeVisible();
});
