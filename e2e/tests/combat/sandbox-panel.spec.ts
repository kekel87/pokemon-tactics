import { expect, test } from "../../fixtures";

test("panneau du bac à sable : H le masque, la scène prend la place sans s'étirer", async ({
  page,
  bootSandbox,
}) => {
  await bootSandbox({ seed: 12345 });
  // Taille dessinée contre taille à l'écran : égales, l'image n'est ni étirée ni écrasée.
  const drawn = () =>
    page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      if (canvas === null) {
        throw new Error("no canvas");
      }
      return {
        height: canvas.clientHeight,
        stretch: canvas.width / canvas.height / (canvas.clientWidth / canvas.clientHeight),
      };
    });
  const { height } = await drawn();

  await page.keyboard.press("h");
  await expect.poll(async () => (await drawn()).height).toBeGreaterThan(height);
  await expect.poll(async () => (await drawn()).stretch).toBeCloseTo(1, 1);

  await page.keyboard.press("h");
  await expect.poll(async () => (await drawn()).height).toBe(height);
  await expect.poll(async () => (await drawn()).stretch).toBeCloseTo(1, 1);
});
