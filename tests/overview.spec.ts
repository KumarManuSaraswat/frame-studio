import { expect, test } from "@playwright/test";

test("overview links, gallery and release readiness", async ({ page }) => {
  async function snapshot(name: string) {
    if (process.env.FRAME_SCREENSHOTS !== "1") return;
    await page.mouse.move(0,0);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).filter(img => img.offsetWidth > 0).map(img => img.decode()));
    });
    await page.screenshot({path: "docs/" + name + ".jpg", quality: 92, animations: "disabled"});
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto("/");
  await expect(page.getByText("4 of 6 tasks complete")).toBeVisible();
  await snapshot("overview");
  await page.setViewportSize({ width: 390, height: 844 });
  await snapshot("phone");
  await page.getByRole("button", {name:"Review release readiness"}).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow","67");
  await page.keyboard.press("Escape");
  await page.getByRole("heading", {name:"Upcoming releases"}).locator("..").getByRole("link").click();
  await expect(page.getByText("5 releases · Upcoming")).toBeVisible();
  await page.getByRole("link", {name:"Overview", exact:true}).click();
  await page.setViewportSize({width:1366, height:900});
  await page.getByRole("button", {name:"Open Idea Machine"}).click();
  await page.getByRole("button", {name:"Open sample"}).click();
  await expect(page.getByRole("heading",{name:"Sample copy"})).toBeVisible();
  await snapshot("idea-machine");
  await page.getByRole("link", {name:"Releases", exact:true}).click();
  await expect(page.getByRole("button",{name:/^Open /})).toHaveCount(7);
  await page.getByRole("button",{name:"Open Afterlight"}).click();
  await page.getByLabel("Trailer",{exact:true}).check();
  await page.getByRole("button",{name:"Save changes"}).click();
  await page.getByRole("link", {name:"Overview", exact:true}).click();
  await expect(page.getByText("5 of 6 tasks complete")).toBeVisible();
});
