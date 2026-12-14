import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true });

async function fitsScreen(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const sizes = await page.evaluate(() => ({
    layout: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(sizes.layout).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(sizes.viewport).toBe(page.viewportSize()!.width);
}

test("phone navigation, filters and compact releases work by touch", async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await page.goto("/");
  const nav = page.getByRole("navigation", {name: "Workspace"});
  await expect(page.getByRole("button", {name: "View release", exact:true})).toBeInViewport({ratio: 1});
  await fitsScreen(page);
  await nav.getByText("Releases").tap();
  await page.getByRole("button", {name: "Show compact list"}).tap();
  await expect(page.getByRole("button", {name: "Open Blue Hour"})).toBeInViewport({ratio: 1});
  await page.getByRole("button", {name: "Filters"}).tap();
  await page.getByLabel("Status", {exact:true}).selectOption("In Production");
  await expect(page.getByRole("button", {name: "Open Static Hearts"})).toBeVisible();
  await fitsScreen(page);
  const filters = page.getByRole("combobox");
  await expect(filters).toHaveCount(4);
  for (const filter of await filters.all()) {
    expect((await filter.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(filter).toHaveCSS("font-size", "16px");
  }
  await page.getByRole("button", {name: "Show gallery"}).tap();
  await expect(page.getByLabel("Status", {exact:true})).toHaveValue("In Production");
  await page.getByRole("button", {name: "New release"}).tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Release title")).not.toBeFocused();
  await page.setViewportSize({width: 740, height: 360});
  await expect(dialog.getByRole("button", {name: "Create release"})).toBeInViewport({ratio: 1});
  await dialog.getByRole("button", {name: "Cancel"}).tap();
  await fitsScreen(page);
});

test("long copy fits above phone navigation and can be reopened and used", async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto("/#idea-machine");
  const button = (name: string) => page.getByRole("button", {name, exact:true});
  await expect(button("Generate copy")).toBeInViewport({ratio: 1});
  await button("Open sample").tap();
  const title = "A".repeat(100);
  await page.getByLabel("Selected title").fill(title);
  await page.getByLabel("Hashtags", {exact:true}).fill("B".repeat(56));
  await button("Add hashtag").tap();
  await page.setViewportSize({width: 360, height: 740});
  await fitsScreen(page);
  await button("Save idea").tap();
  await page.getByRole("link", {name: "Saved ideas"}).tap();
  await page.getByRole("button", {name: /Dead Air/}).tap();
  await button("View copy").tap();
  await expect(page.getByLabel("Selected title")).toHaveValue(title);
  const create = button("Create release");
  await expect(create).toBeInViewport({ratio: 1});
  const bar = await page.getByRole("navigation").boundingBox();
  const action = await create.boundingBox();
  expect(action!.y + action!.height).toBeLessThanOrEqual(bar!.y);
  await create.tap();
  await expect(page.getByLabel("Release title")).toHaveValue(title);
  await fitsScreen(page);
});
