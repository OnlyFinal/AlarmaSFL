"use strict";

// Browser-level acceptance checks for navigation, user actions and calculations. Remote APIs are deliberately
// replaced with empty JSON fixtures: this validates page rendering, delegated
// UI events and deterministic local workflows without depending on live SFL data.
const assert = require("node:assert/strict");

const playwrightPath = process.env.PLAYWRIGHT_MODULE || "playwright";
const { chromium } = require(playwrightPath);

// CI runs this suite on Ubuntu 24.04 for the pinned Playwright Chromium build.
const baseURL = process.env.ALARMASFL_BASE_URL || "http://127.0.0.1:4173";
const baseOrigin = new URL(baseURL).origin;
const transparentPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII=",
  "base64"
);

async function openPage(page, id) {
  const button = page.locator(`#navigation [data-page="${id}"]`);
  await button.evaluate(element => {
    let parent = element.closest("details");
    while (parent) {
      parent.open = true;
      parent = parent.parentElement?.closest("details") || null;
    }
  });
  await button.click();
  await page.waitForFunction(
    expected => localStorage.getItem("sfl_web_page") === expected,
    id,
    { timeout: 7000 }
  );
  await page.waitForTimeout(40);

  const errorCard = page.locator("#pageRoot .page-error");
  if (await errorCard.count()) {
    throw new Error(`La página "${id}" falló al renderizar: ${await errorCard.innerText()}`);
  }
  const body = (await page.locator("#pageRoot").innerText()).trim();
  assert.ok(body.length > 0, `La página "${id}" debe mostrar contenido`);
}

async function main() {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];

  page.on("pageerror", error => pageErrors.push(error.message));
  await page.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === baseOrigin) {
      return route.continue();
    }
    if (request.resourceType() === "image") {
      return route.fulfill({
        status: 200,
        contentType: "image/png",
        body: transparentPng,
        headers: { "access-control-allow-origin": "*" }
      });
    }
    if (request.method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET,POST,OPTIONS",
          "access-control-allow-headers": "*"
        }
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "{}",
      headers: { "access-control-allow-origin": "*" }
    });
  });

  try {
    await page.goto(`${baseURL}/index.html`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.locator("#navigation [data-page]").first().waitFor({ timeout: 30000 });
    await page.waitForFunction(
      () => Boolean(localStorage.getItem("sfl_web_page")) &&
        Boolean(document.querySelector("#pageRoot")?.textContent.trim()),
      null,
      { timeout: 60000 }
    );

    // Exercise every navigation destination through the real delegated click handler.
    const ids = await page.locator("#navigation [data-page]").evaluateAll(nodes =>
      nodes.map(node => node.dataset.page)
    );
    assert.equal(ids.length, 39, "La navegación debe contener 36 páginas de referencia y 3 herramientas propias.");
    for (const id of ids) {
      await openPage(page, id);
    }
    console.log(`OK: ${ids.length} destinos de navegación renderizan sin errores.`);

    // Verify the guide form persists the user's inputs locally.
    await openPage(page, "guide");
    await page.locator("#guideLevel").fill("76");
    await page.locator("#guideGoal").fill("Validación E2E");
    await page.locator('[data-action="save-guide"]').click();
    const savedGuide = await page.evaluate(() => JSON.parse(localStorage.getItem("sfl_guide_progress") || "null"));
    assert.equal(savedGuide?.level, "76");
    assert.equal(savedGuide?.goal, "Validación E2E");
    console.log("OK: la guía guarda el progreso local.");

    // Known 3x3 solver scenario: a sand clue in the centre forces its four
    // orthogonal neighbours to be safe; diagonals are not included.
    await openPage(page, "digging");
    await page.locator("#digRows").fill("3");
    await page.locator("#digCols").fill("3");
    await page.locator('[data-action="dig-resize"]').click();
    await page.locator("#digTool").selectOption("sand");
    await page.locator('[data-cell="4"]').click();
    await page.locator('[data-action="dig-solve"]').click();
    const diggingResult = await page.locator("#digResult").innerText();
    assert.match(diggingResult, /Vecinos seguros vacíos:\s*4/);
    await page.locator('[data-action="dig-clear"]').click();
    const boardCleared = await page.locator("#digBoard [data-cell]").evaluateAll(nodes =>
      nodes.every(node => node.dataset.state === "unknown")
    );
    assert.equal(boardCleared, true, "Limpiar tablero debe borrar todas las marcas.");
    console.log("OK: el solver y las acciones de crear/limpiar tablero funcionan.");

    // Exercise the actual animal reference tabs and the individual animal filter.
    await openPage(page, "animals");
    await page.locator('[data-animal-tab="food"]').click();
    assert.equal(await page.locator('[data-animal-panel="food"]').isVisible(), true);
    await page.locator('[data-animal-tab="animals"]').click();
    await page.locator('[data-animal-select="Vaca"]').click();
    const visibleAnimals = await page.locator('[data-animal-reference]:visible').evaluateAll(nodes =>
      nodes.map(node => node.dataset.animalReference)
    );
    assert.deepEqual(visibleAnimals, ["Vaca"]);
    console.log("OK: las pestañas y el filtro de animales responden.");

    // Reproduce a known purchase/resale calculation in the browser UI:
    // 10 FLOWER / 2 FLOWER per unit = 5 units; selling at 2.5 with 10% fee
    // returns 11.25 FLOWER net, for 1.25 FLOWER profit.
    await openPage(page, "calculators");
    await page.locator("#calcInvestment").fill("10");
    await page.locator("#calcBuy").fill("2");
    await page.locator("#calcSell").fill("2.5");
    await page.locator("#calcFee").fill("10");
    await page.locator('[data-action="calc-buy-sell"]').click();
    const calcResult = await page.locator("#calcResult").innerText();
    assert.match(calcResult, /Beneficio/i);
    assert.match(calcResult, /1[.,]25/);
    console.log("OK: la calculadora muestra el beneficio esperado de 1.25 FLOWER.");

    await openPage(page, "audit");
    const auditText = await page.locator("#pageRoot").innerText();
    assert.match(auditText, /Compra y reventa|Calculadoras/i);
    assert.deepEqual(pageErrors, [], "No deben aparecer excepciones JavaScript sin controlar.");
    console.log("OK: la acción calculada aparece en Auditoría y no hubo excepciones JavaScript.");
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
