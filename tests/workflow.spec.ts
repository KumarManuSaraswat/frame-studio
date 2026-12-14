import { test, expect, type Page } from "@playwright/test";
import { dateKey } from "../lib/releases";
import { EXAMPLE, SAMPLE } from "../lib/seed";

async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1440, 768, 390, 360]) {
  test("sample to published release at " + width + "px", async ({page,context}) => {
    await page.setViewportSize({width,height:width === 1440 ? 960 : 830});
    await context.grantPermissions(["clipboard-write", "clipboard-read"]);
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto("/");
    await expect(page.getByRole("heading",{name:"Afterlight"})).toBeVisible();
    await checkWidth(page);
    await page.getByRole("link",{name:"Idea Machine"}).click();
    await page.getByRole("button",{name:"Generate copy"}).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("at least 10");
    await page.getByRole("button",{name:"Try example"}).click();
    await expect(page.getByLabel("Creative concept")).toHaveValue(EXAMPLE.concept);
    await checkWidth(page);
    await page.getByRole("button",{name:"Open sample"}).click();
    await page.getByRole("radio",{name:/Choose title 2/}).check();
    const title = "Dead Air • The Returning Signal";
    await expect(page.getByLabel("Selected title")).toHaveValue(SAMPLE.titles[1]);
    await page.getByLabel("Selected title").fill(title);
    await page.getByLabel("Description",{exact:true}).fill("One voice in the dark.");
    await page.getByRole("button",{name:"Remove #Space"}).click();
    await page.getByLabel("Hashtags",{exact:true}).fill("Transmission");
    await page.getByRole("button",{name:"Add hashtag"}).click();
    await page.getByRole("button",{name:"Copy all"}).click();
    await expect(page.getByText("Copied to clipboard")).toBeVisible();
    const clipboard = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
    expect(clipboard).toContain(title + "\n\nOne voice in the dark.");
    expect(clipboard).toContain("#Transmission");
    expect(clipboard).not.toContain("#Space");
    await checkWidth(page);
    await page.getByRole("button",{name:"Save idea"}).click();
    await page.getByRole("link",{name:"Saved ideas"}).click();
    await page.reload();
    await page.getByRole("button",{name:/Dead Air/}).click();
    await expect(page.getByLabel("Selected title")).toHaveValue(title);
    await page.getByRole("button",{name:"Create release"}).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByLabel("Release title")).toHaveValue(title);
    await expect(drawer.getByLabel("Description")).toHaveValue("One voice in the dark.");
    await expect(drawer.getByLabel("Hashtags")).toHaveValue(/#Transmission/);
    await expect(drawer.getByLabel("Concept")).toHaveValue(EXAMPLE.concept);
    await expect(drawer.getByLabel("Genre")).toHaveValue(EXAMPLE.genre);
    await expect(drawer.getByRole("button",{name:"Mysterious"})).toHaveAttribute("aria-pressed","true");
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate()+1);
    await drawer.getByLabel("Planned date").fill(dateKey(tomorrow));
    await drawer.getByLabel("Status").selectOption("Scheduled");
    for (const task of ["Credits","Cover artwork","Trailer"]) await drawer.getByLabel(task,{exact:true}).check();
    await expect(drawer.getByRole("progressbar")).toHaveAttribute("aria-valuenow","67");
    await drawer.getByRole("button",{name:"Create release"}).click();
    const search = page.getByRole("searchbox");
    await search.fill("returning");
    if (width <= 1060) await page.getByRole("button",{name:/Filters/}).click();
    await page.getByLabel("Status",{exact:true}).selectOption("Scheduled");
    await page.getByLabel("Content type").selectOption("Song");
    await expect(page.getByText("No matching releases")).toBeVisible();
    await page.getByLabel("Content type").selectOption("Short Film");
    await page.getByLabel("Release date").selectOption("Next 7 days");
    await page.getByLabel("Sort by").selectOption("Recently updated");
    await expect(page.getByText("Tomorrow",{exact:true})).toBeVisible();
    await checkWidth(page);
    await page.reload();
    await page.getByRole("button",{name:"Open " + title}).click();
    await expect(drawer.getByLabel("Planned date")).toHaveValue(dateKey(tomorrow));
    await expect(drawer.getByRole("progressbar")).toHaveAttribute("aria-valuenow","67");
    await expect(drawer.getByLabel("Status")).toHaveValue("Scheduled");
    await drawer.getByLabel("Status").selectOption("Published");
    await drawer.getByRole("button",{ name:"Save changes" }).click();
    const warning = page.getByRole("dialog",{name:"Mark as published?"});
    await expect(warning.getByText("Distribution links")).toBeVisible();
    await warning.getByRole("button",{name:"Review tasks"}).click();
    await drawer.getByLabel("Distribution links").check();
    await drawer.getByLabel("Final film export").check();
    await drawer.getByRole("button",{ name:"Save changes" }).click();
    await expect(page.getByRole("heading",{name:"Archive"})).toBeVisible();
    await search.fill(title);
    await checkWidth(page);
    await page.getByRole("button",{name:"Open " + title}).click();
    await expect(drawer.getByLabel("Published on")).toHaveValue(dateKey(new Date()));
    await expect(drawer.getByLabel("Description")).toHaveValue("One voice in the dark.");
    await expect(drawer.getByRole("progressbar")).toHaveAttribute("aria-valuenow","100");
    expect(errors).toEqual([]);
  });
}

test("an API error preserves the concept and offers a working retry", async ({page}) => {
  let calls = 0;
  await page.route("**/api/generate", route => {
    calls++;
    return calls === 1 ? route.fulfill({status:429,json:{error:"Test quota reached"}}) :
      route.fulfill({json:{...SAMPLE, titles:["One","Two","Three"]}});
  });
  await page.goto("/#idea-machine");
  await page.getByRole("button",{name:"Try example"}).click();
  await page.getByRole("button",{name:"Generate copy"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Test quota reached");
  await expect(page.getByLabel("Creative concept")).toHaveValue(EXAMPLE.concept);
  await page.getByRole("button",{name:"Retry"}).click();
  await expect(page.getByLabel("Selected title")).toHaveValue("One");
  await page.getByRole("button",{name:"Regenerate"}).click();
  await expect(page.getByRole("radio")).toHaveCount(3);
  expect(calls).toBe(3);
});
