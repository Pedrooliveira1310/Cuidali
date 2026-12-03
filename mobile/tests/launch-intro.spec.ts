import { expect, test } from "@playwright/test";

test.describe("abertura do Cuidali no celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("reproduz o vídeo, abre o aplicativo e não repete ao recarregar", async ({ page }) => {
    await page.goto("/");
    const intro = page.getByRole("dialog", { name: "Abertura do Cuidali" });
    await expect(intro).toBeVisible();
    const video = intro.locator("video");
    await expect.poll(() => video.evaluate(node => {
      const media = node as HTMLVideoElement;
      return media.muted && media.currentTime > 0 && media.videoHeight > media.videoWidth;
    })).toBe(true);
    await expect(intro).toHaveCount(0, { timeout: 8000 });
    const login = page.getByRole("button", { name: "Já tenho conta · Entrar", exact: true });
    await expect(login).toBeVisible();
    await page.reload();
    await expect(login).toBeVisible();
    await expect(intro).toHaveCount(0);
  });

  test("permite pular a abertura", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Pular abertura", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Abertura do Cuidali" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Já tenho conta · Entrar", exact: true })).toBeVisible();
  });

  test("abre normalmente quando o vídeo falha", async ({ page }) => {
    await page.route("**/cuidali-intro.mp4", route => route.abort());
    await page.goto("/");
    await expect(page.getByRole("dialog", { name: "Abertura do Cuidali" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Já tenho conta · Entrar", exact: true })).toBeVisible();
  });

  test("respeita a preferência de movimento reduzido", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Já tenho conta · Entrar", exact: true })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Abertura do Cuidali" })).toHaveCount(0);
  });
});
