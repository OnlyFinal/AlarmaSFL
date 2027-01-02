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


async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    offenders: [...document.querySelectorAll("body *")].map(node => {
      const rect = node.getBoundingClientRect();
      return {
        tag: node.tagName.toLowerCase(),
        id: node.id || "",
        className: typeof node.className === "string" ? node.className : "",
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        overflowX: getComputedStyle(node).overflowX
      };
    }).filter(node => node.right > document.documentElement.clientWidth + 1 && node.left < document.documentElement.clientWidth)
      .slice(0, 12)
  }));
  assert.ok(
    metrics.document <= metrics.viewport + 1 && metrics.body <= metrics.viewport + 1,
    `${label}: desbordamiento horizontal (${JSON.stringify(metrics)})`
  );
}

async function openMobilePage(page, id) {
  const toggle = page.locator("#mobileNavToggle");
  if (await toggle.getAttribute("aria-expanded") !== "true") {
    await toggle.click();
  }
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator("#navigation").isVisible(), true);
  await openPage(page, id);
  assert.equal(await toggle.getAttribute("aria-expanded"), "false",
    "La navegación móvil debe cerrarse después de elegir una sección.");
}

async function main() {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  let inventoryFarmWoodAmount = 5;

  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") pageErrors.push("console: " + message.text()); });
  await page.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === baseOrigin) {
      return route.continue();
    }
    if (url.origin === "https://alarmasfl.finalshadovv.workers.dev") {
      if (url.pathname === "/v1/farm/e2e-inventory-farm") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: { farm: { island: { type: "basic" }, bumpkin: { equipped: {
              background: "Farm Background",
              body: "Beige Farmer Potion",
              hair: "Basic Hair",
              shirt: "Red Farmer Shirt",
              pants: "Farmer Pants",
              shoes: "Black Farmer Boots"
            } }, inventory: {
              Wood: { amount: inventoryFarmWoodAmount },
              "Sunflower Seeds": { amount: 3 }
            } } }
          }),
          headers: { "access-control-allow-origin": "*" }
        });
      }
      const payload = url.pathname === "/v1/marketplace/current"
        ? { items: [], captured_at: null, market: "p2p" }
        : {};
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload), headers: { "access-control-allow-origin": "*" } });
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
    // Expand the first group explicitly so the smoke test is independent of persisted disclosure state.
    const firstNavGroup = page.locator("#navigation .nav-group").first();
    await page.waitForFunction(() => document.querySelector("#navigation .nav-group") || document.querySelector("#pageRoot .error-detail"), null, { timeout: 30000 });
    if (!(await firstNavGroup.count())) {
      const bootError = await page.locator("#pageRoot .error-detail").textContent().catch(() => "sin detalle");
      throw new Error("La navegación no se generó. Error de arranque: " + bootError + ". Consola: " + (pageErrors.join(" | ") || "sin errores de consola"));
    }
    await firstNavGroup.evaluate(element => { element.open = true; });
    await page.locator("#navigation [data-page]").first().waitFor({ state: "visible", timeout: 30000 });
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
    await openPage(page, "overview");
    assert.equal(await page.locator("#pageTitleMark").innerText(), "⌂");
    assert.equal(await page.locator(".overview-hero-visual").isVisible(), true);
    assert.equal(await page.locator(".hero-float-market strong").count(), 1);
    assert.equal(await page.locator(".hero-float-alerts strong").count(), 1);
    assert.equal(await page.locator(".nav-group-count").count(), 3);
    await assertNoHorizontalOverflow(page, "Resumen visual 1440 px");
    console.log("OK: identidad visual, icono contextual, hero ilustrado y contadores de navegación.");

    // Responsive acceptance: wide desktop keeps the persistent sidebar, while
    // tablet/mobile use an accessible collapsible menu and never scroll sideways.
    assert.equal(await page.locator("#mobileNavToggle").isVisible(), false,
      "El botón móvil no debe aparecer en escritorio ancho.");
    assert.equal(await page.locator("#navigation").isVisible(), true,
      "La navegación lateral debe permanecer visible en escritorio.");
    await assertNoHorizontalOverflow(page, "Escritorio 1440 px");

    await page.setViewportSize({ width: 768, height: 1024 });
    assert.equal(await page.locator("#mobileNavToggle").isVisible(), true,
      "En tablet debe aparecer el menú compacto.");
    assert.equal(await page.locator("#navigation").isVisible(), false,
      "En tablet la navegación debe comenzar plegada.");
    await openMobilePage(page, "overview");
    await assertNoHorizontalOverflow(page, "Tablet 768 px");

    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.locator("#mobileNavToggle").isVisible(), true);
    assert.equal(await page.locator("#navigation").isVisible(), false);
    const mobilePages = ["production", "market", "digging", "animals", "skills", "inventory", "calculators"];
    for (const id of mobilePages) {
      await openMobilePage(page, id);
      await assertNoHorizontalOverflow(page, `Móvil 390 px · ${id}`);
    }
    const mobileTable = page.locator("#pageRoot .table-wrap").first();
    if (await mobileTable.count()) {
      const overflowX = await mobileTable.evaluate(node => getComputedStyle(node).overflowX);
      assert.ok(["auto", "scroll"].includes(overflowX),
        "Las tablas deben conservar desplazamiento horizontal dentro de su propio contenedor en móvil.");
    }
    const touchTargets = await page.locator("#pageRoot .btn").evaluateAll(nodes =>
      nodes.map(node => Math.round(node.getBoundingClientRect().height))
    );
    assert.ok(touchTargets.every(height => height >= 40),
      "Los botones principales deben tener un alto táctil mínimo de 40 px en móvil.");
    console.log("OK: escritorio, tablet y móvil se adaptan sin desbordamiento horizontal; menú y controles táctiles funcionan.");

    // Return to the desktop layout before the remaining desktop-only interaction scenarios.
    await page.setViewportSize({ width: 1440, height: 1000 });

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

    // Save a skill build and compare it with the current plan.
    await openPage(page, "skills");
    await page.locator("#skillTotalPoints").fill("8");
    await page.locator("#skillTotalPoints").press("Tab");
    await page.locator("#skillShards").fill("8");
    await page.locator("#skillShards").press("Tab");
    await page.locator('[data-skill-rank="Green Thumb"][data-rank="1"]').click();
    await page.locator('[data-skill-rank="Young Farmer"][data-rank="1"]').click();
    await page.locator('[data-skill-rank="Experienced Farmer"][data-rank="1"]').click();
    page.once("dialog", dialog => dialog.accept("Build A · Básica"));
    await page.locator('[data-skill-slot-save="0"]').click();
    await page.locator('[data-skill-rank="Green Thumb"][data-rank="2"]').click();
    await page.locator('[data-skill-view="compare"]').click();
    await page.locator("#skillCompareLeft").selectOption("slot:0");
    await page.locator("#skillCompareRight").selectOption("current");
    const compareText = await page.locator("#pageRoot").innerText();
    assert.match(compareText, /Build A · Básica/);
    assert.match(compareText, /Green Thumb/);
    assert.match(compareText, /\+1/);
    assert.match(compareText, /Ascension Shards/);
    console.log("OK: Skills guarda builds y compara rangos, puntos y Ascension Shards.");

    // Inventory cost inputs persist locally; snapshots compare quantities for the same farm only.
    await page.evaluate(() => {
      localStorage.setItem("sfl_farm_id", "e2e-inventory-farm");
      localStorage.setItem("sfl_farm_data", JSON.stringify({
        data: { farm: { island: { type: "basic" }, bumpkin: { equipped: {
          background: "Farm Background",
          body: "Beige Farmer Potion",
          hair: "Basic Hair",
          shirt: "Red Farmer Shirt",
          pants: "Farmer Pants",
          shoes: "Black Farmer Boots"
        } }, inventory: {
          Wood: { amount: 5 },
          "Sunflower Seeds": { amount: 3 }
        } } }
      }));
      localStorage.setItem("sfl_reference_tables", "{}");
      localStorage.setItem("sfl_inventory_snapshots", "[]");
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#navigation [data-page]").first().waitFor({ timeout: 30000 });
    await openPage(page, "overview");
    await page.waitForFunction(
      () => Boolean(document.querySelector(".overview-bumpkin-img")?.getAttribute("src")?.includes("/bumpkin_image/0_v1_")),
      null,
      { timeout: 7000 }
    );
    const bumpkinSrc = await page.locator(".overview-bumpkin-img").getAttribute("src");
    assert.ok(bumpkinSrc.includes("/0_v1_32_1_5_13_20_22/100"),
      "Resumen debe componer el Bumpkin con las prendas equipadas en el perfil.");
    console.log("OK: el Resumen representa el Bumpkin real a partir de sus prendas equipadas.");
    await openPage(page, "inventory");
    await page.waitForFunction(
      () => document.querySelectorAll("#pageRoot [data-inventory-cost]").length === 2,
      null,
      { timeout: 7000 }
    );
    assert.equal(await page.locator("[data-inventory-cost]").count(), 2,
      "Cada objeto debe tener un campo de coste propio editable.");
    await page.locator('[data-inventory-cost="Wood"]').fill("0.025");
    await page.locator('[data-inventory-cost="Wood"]').press("Tab");
    const savedCosts = await page.evaluate(() => JSON.parse(localStorage.getItem("sfl_reference_tables") || "{}"));
    assert.equal(savedCosts["inventory:e2e-inventory-farm:replacement:Wood"], 0.025,
      "El coste unitario manual debe guardarse en el navegador.");
    await page.locator("#inventorySearch").fill("wood");
    const filteredRows = await page.locator("#inventoryTable tbody tr:visible").count();
    assert.equal(filteredRows, 1, "La búsqueda debe filtrar el inventario sin borrar los otros objetos.");
    await page.locator("#inventorySearch").fill("");
    await page.locator('[data-action="inventory-snapshot"]').click();
    const savedSnapshot = await page.evaluate(() => JSON.parse(localStorage.getItem("sfl_inventory_snapshots") || "[]")[0]);
    assert.equal(savedSnapshot.farmId, "e2e-inventory-farm");
    assert.equal(savedSnapshot.values.Wood, 5);
    await page.evaluate(() => {
      const farm = JSON.parse(localStorage.getItem("sfl_farm_data"));
      farm.data.farm.inventory.Wood.amount = 9;
      localStorage.setItem("sfl_farm_data", JSON.stringify(farm));
      const history = JSON.parse(localStorage.getItem("sfl_inventory_snapshots") || "[]");
      history.unshift({ at: Date.now(), farmId: "another-farm", values: { Wood: 999 } });
      localStorage.setItem("sfl_inventory_snapshots", JSON.stringify(history));
    });
    inventoryFarmWoodAmount = 9;
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#navigation [data-page]").first().waitFor({ timeout: 30000 });
    await openPage(page, "inventory");
    await page.locator('[data-action="inventory-compare"]').click();
    const woodChange = await page.locator("#inventoryCompare tbody tr").filter({ hasText: "Wood" }).last().locator("td").last().innerText();
    assert.equal(woodChange, "+4",
      "La comparación debe mostrar el cambio real y excluir capturas de otros Farm ID.");
    assert.equal(await page.locator('[data-inventory-cost="Wood"]').inputValue(), "0.025",
      "El coste propio debe mantenerse al recargar la página.");
    console.log("OK: inventario edita costes, filtra objetos y compara capturas por Farm ID.");

    // Exchange converter: one verified rate and coherent reverse calculation.
    await openPage(page, "coin-converter");
    await page.locator("#coinFlower").fill("2");
    await page.locator("#coinRate").fill("250");
    await page.locator('[data-action="coin-convert"]').click();
    assert.match(await page.locator("#coinResult").innerText(), /500 Coins/);
    await page.locator("#coinAmount").fill("500");
    await page.locator('[data-action="coin-reverse"]').click();
    assert.match(await page.locator("#coinResult").innerText(), /2(?:[,.]0+)? FLOWER/);
    assert.equal(await page.evaluate(() => localStorage.getItem("sfl_coin_rate")), "250");
    console.log("OK: conversor con tasa manual única en ambas direcciones.");

    // Generic non-resource object uses the default 10% fee, not a hardcoded 12.5%.
    await openPage(page, "market");
    await page.locator("#appTradeItem").fill("Generic non-resource item");
    await page.locator("#appTradeInvestment").fill("10");
    await page.locator("#appTradeBuy").fill("2");
    await page.locator("#appTradeSell").fill("2.5");
    await page.locator('[data-action="market-profit-calc"]').click();
    const marketCalcText = await page.locator("#appTradeResult").innerText();
    assert.match(marketCalcText, /10%/);
    assert.match(marketCalcText, /1[.,]25/);
    console.log("OK: calculadora de Mercado usa la comisión del tipo de objeto.");

    await openPage(page, "fishing");
    await page.locator("#fishProcessingProduct").selectOption("Fish Flake");
    await page.locator("#fishProcessingSeason").selectOption("spring");
    await page.locator("#fishProcessingBatches").fill("1");
    await page.locator('[data-action="fish-processing-calc"]').click();
    const processText = await page.locator("#fishProcessingResult").innerText();
    assert.match(processText, /Anchovy/);
    assert.match(processText, /Porgy/);
    assert.match(processText, /Sea Bass/);
    assert.match(processText, /1\s?h/);
    await page.locator("#fishMapPieceChapter").selectOption("Crabs and Traps");
    const pieceText = await page.locator("#fishMapPieceRows").innerText();
    assert.match(pieceText, /Anchovy/);
    assert.match(pieceText, /Giant Isopod/);
    await page.locator("#fishChumSearch").fill("Iron");
    assert.match(await page.locator("#fishChumRows").innerText(), /5/);
    await page.locator("#fishChumSearch").fill("");
    assert.equal(await page.locator("#crustaceanRows tbody tr").count(), 16);
    await page.locator("#crustaceanSearch").fill("Lobster");
    assert.equal(await page.locator("#crustaceanRows tbody tr").count(), 1);
    assert.match(await page.locator("#crustaceanRows").innerText(), /Wild Grass|Frost Pebble/);
    console.log("OK: recetas estacionales, probabilidades de mapas, chum y 16 crustáceos se muestran y filtran.");

    await openPage(page, "pumpkin-pete-quests");
    await page.locator("#peteQuestion").fill("E2E: Golden Fish");
    await page.locator("#peteAnswer").fill("Catch it!");
    await page.locator("#peteReward").fill("0.25");
    await page.locator('[data-action="pete-save"]').click();
    await page.locator("#peteSearch").fill("Golden Fish");
    assert.match(await page.locator("#peteArchiveRows").innerText(), /Catch it!/);
    console.log("OK: archivo local de Pumpkin Pete guarda y busca preguntas.");

    await openPage(page, "videos");
    await page.locator("#videoTitle").fill("E2E fishing walkthrough");
    await page.locator("#videoTopic").fill("Pesca");
    await page.locator("#videoUrl").fill("https://www.youtube.com/watch?v=_tC5eExK6G4");
    await page.locator('[data-action="video-add"]').click();
    await page.locator("#videoSearch").fill("fishing");
    assert.match(await page.locator("#videoArchiveRows").innerText(), /E2E fishing walkthrough/);
    console.log("OK: biblioteca local de vídeos añade y filtra URLs HTTPS.");

    await openPage(page, "inventory");
    await page.locator('[data-inventory-appraisal="Wood"]').fill("0.5");
    await page.locator('[data-inventory-appraisal="Wood"]').press("Tab");
    const savedAppraisal = await page.evaluate(() => JSON.parse(localStorage.getItem("sfl_reference_tables") || "{}"));
    assert.equal(savedAppraisal["inventory:e2e-inventory-farm:appraisal:Wood"], 0.5);
    assert.equal(await page.locator("#pageRoot [data-action='inventory-export']").count(), 1);
    console.log("OK: valoración manual de inventario separada del precio P2P.");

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
