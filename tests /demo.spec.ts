import { test, expect } from "@playwright/test";

const key = "ucal-crew-demo-v1";

test("recorrido completo, persistencia y restablecimiento", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "MURO CONECTA UCAL" })).toBeVisible();

  // Explorar Música y leer la tarjeta requerida.
  await page.getByRole("button", { name: "Ver todas las tarjetas de Música", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", {
    name: "Heroes — David Bowie — Luna_93", exact: true
  }).click();
  await expect(page.getByRole("dialog").getByText("Luna_93 · Música")).toBeVisible();

  // El interés se activa y desactiva sin acumular clics.
  await page.getByRole("button", { name: "También me interesa (0)", exact: true }).click();
  await expect(page.getByRole("button", { name: "También me interesa (1)", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "También me interesa (1)", exact: true }).click();
  await expect(page.getByRole("button", { name: "También me interesa (0)", exact: true }))
    .toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "También me interesa (0)", exact: true }).click();
  await page.keyboard.press("Escape");

  // Publicar una tarjeta.
  const music = page.getByRole("region", { name: "Música", exact: true });
  await music.getByRole("button", { name: "Añadir tarjeta", exact: true }).click();
  await page.getByLabel("Seudónimo", { exact: true }).fill("JuradoDemo");
  await page.getByLabel("Interés o tema", { exact: true }).fill("Bandas sonoras");
  await page.getByLabel(/Mensaje breve/).fill("Me gustaría intercambiar canciones de películas.");
  await page.getByLabel("lila", { exact: true }).check();
  await page.getByRole("button", { name: "Colocar en el muro", exact: true }).click();
  await expect(music.getByText("3 publicaciones", { exact: true })).toBeVisible();
  await music.getByRole("button", { name: "Bandas sonoras — JuradoDemo", exact: true }).click();
  await page.getByRole("button", { name: "También me interesa (0)", exact: true }).click();

  // Entrar y unirse a una comunidad.
  await page.getByRole("button", { name: "Ver comunidad", exact: true }).click();
  await page.getByRole("button", { name: "Unirme a esta comunidad", exact: true }).click();
  await expect(page.getByRole("button", { name: "Ya formas parte", exact: true })).toBeVisible();
  await page.getByLabel("Comparte una idea", { exact: true }).fill("Llevaré una canción para compartir.");
  await page.getByRole("button", { name: "Publicar mensaje", exact: true }).click();
  await expect(page.getByText("Llevaré una canción para compartir.", { exact: true })).toBeVisible();

  // Actividad, mesa e intención de participar.
  await page.getByRole("button", {
    name: "Ver actividad: Conversatorio: canciones que nos acompañan", exact: true
  }).click();
  await expect(page.getByRole("img", {
    name: "Seis mesas. La actividad se realiza en la mesa 1.", exact: true
  })).toBeVisible();
  await expect(page.locator(".table.selected")).toContainText("Mesa 1");
  await page.getByRole("button", { name: "Me interesa participar", exact: true }).click();
  await expect(page.getByRole("button", { name: "Interés registrado · Retirar", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");

  // Proponer un tema y consultar el estado.
  await page.getByRole("button", { name: "Proponer tema", exact: true }).click();
  await page.getByLabel("Nombre del tema", { exact: true }).fill("Club de animación");
  await page.getByLabel("Descripción breve", { exact: true }).fill("Compartir cortos y procesos creativos.");
  await page.getByRole("button", { name: "Enviar propuesta", exact: true }).click();
  await expect(page.getByText("Estado actual:", { exact: false })).toContainText("Propuesto");
  await page.keyboard.press("Escape");

  // Cambiar estado desde los controles.
  await page.getByRole("button", { name: "Controles de demostración", exact: true }).click();
  await page.getByLabel("Estado de Club de animación", { exact: true }).selectOption("En preparación");
  await page.getByLabel("Estado de Mesa 1", { exact: true }).selectOption("en-partida");

  // Recargar y verificar lo persistido.
  await page.reload();
  await expect(page.getByLabel("Estado de Club de animación", { exact: true }))
    .toHaveValue("En preparación");
  await expect(page.getByLabel("Estado de Mesa 1", { exact: true })).toHaveValue("en-partida");

  const saved = await page.evaluate(storageKey =>
    JSON.parse(localStorage.getItem(storageKey)!), key
  );
  expect(saved.cards.find((card: { interest: string }) => card.interest === "Bandas sonoras").liked).toBe(true);
  expect(saved.joined).toContain("musica");
  expect(saved.activities.find((activity: { id: string }) => activity.id === "actividad-1").interested).toBe(true);
  expect(saved.messages.some((message: { text: string }) =>
    message.text === "Llevaré una canción para compartir."
  )).toBe(true);

  // Restablecimiento con confirmación.
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Restablecer datos iniciales", exact: true }).click();
  await expect(music.getByText("2 publicaciones", { exact: true })).toBeVisible();

  await page.reload();
  const reset = await page.evaluate(storageKey =>
    JSON.parse(localStorage.getItem(storageKey)!), key
  );
  expect(reset.cards).toHaveLength(12);
  expect(reset.joined).toHaveLength(0);
  expect(reset.proposals).toHaveLength(1);
  expect(reset.cards.every((card: { liked: boolean }) => !card.liked)).toBe(true);
  expect(reset.activities.every((activity: { date: string }) =>
    Date.parse(activity.date) > Date.now()
  )).toBe(true);
  expect(errors).toEqual([]);
});

test("validación de formularios, búsqueda vacía y almacenamiento incorrecto", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("region", { name: "Música", exact: true })
    .getByRole("button", { name: "Añadir tarjeta", exact: true }).click();
  await page.getByRole("button", { name: "Colocar en el muro", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("seudónimo");
  await page.keyboard.press("Escape");

  await page.getByRole("searchbox").fill("interés-inexistente-xyz");
  await expect(page.getByText(/No encontramos tarjetas/)).toBeVisible();
  await page.getByRole("button", { name: "Limpiar búsqueda", exact: true }).click();

  await page.evaluate(storageKey => {
    localStorage.setItem(storageKey, JSON.stringify({
      version: 1,
      cards: [{ id: "incompleta" }],
      proposals: [],
      joined: ["categoria-invalida"],
      tables: [null, "estado-invalido"]
    }));
  }, key);
  await page.reload();
  await expect(page.getByRole("heading", { name: "MURO CONECTA UCAL" })).toBeVisible();
  await expect(page.getByText("0 tarjetas para conectar", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Música", exact: true }))
    .toContainText("Este bolsillo espera tu primera tarjeta.");
});

for (const width of [320, 390, 1440]) {
  test(`adaptación a ${width}px, QR y cierre por teclado`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");

    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);

    const qr = page.getByRole("img", {
      name: "QR para abrir las comunidades de Muro Conecta UCAL", exact: true
    });
    await expect(qr).toHaveAttribute("src", /^data:image\/png;base64,/);
    await expect(page.getByRole("link", { name: "Abrir comunidades", exact: true }))
      .toHaveAttribute("href", /#\/comunidades$/);

    await page.getByRole("button", { name: "Explorar comunidades", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator(".community-tile")).toHaveCount(6);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}
