import { expect, test } from "../../fixtures";
import { DUEL_JOHTO_SPECIES } from "../../fixtures/sandbox-configs";

// Cahier §2G (plan 256) : une espèce de Johto entre en combat et joue son tour. Pharamp est dans le
// roster jouable ; la ligne de journal FR prouve qu'elle est montée, active et résout un move.
test("§2G espèce de Johto : Pharamp entre en combat et lance une capacité (journal)", async ({
  page,
  bootSandbox,
}) => {
  const scene = await bootSandbox(DUEL_JOHTO_SPECIES);
  await scene.castFirstMove(2, 2);
  await expect(
    page.getByTestId("battle-log-entry").filter({ hasText: /^Pharamp utilise Griffe/ }),
  ).toBeAttached({ timeout: 10_000 });
});
