import { describe, expect, it } from "vitest";
import { isSoftwareRenderer } from "./software-rendering.js";

describe("isSoftwareRenderer", () => {
  it.each([
    "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
    "llvmpipe, or similar",
    "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)",
  ])("finds the processor behind %s", (name) => {
    expect(isSoftwareRenderer(name)).toBe(true);
  });

  it.each([
    "ANGLE (AMD, Radeon RX 7900 XT (radeonsi navi31), OpenGL 4.6)",
    "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "Adreno (TM) 650",
    "Apple GPU",
    "",
  ])("leaves the graphics card %s alone", (name) => {
    expect(isSoftwareRenderer(name)).toBe(false);
  });
});
