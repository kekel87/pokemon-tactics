/** The drivers that draw on the processor, as WebGL names them in Chrome, Firefox and Windows. */
const SOFTWARE_RENDERERS = /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i;

/** True when the browser found no graphics card: a drawing of the whole screen is then very slow. */
export function isSoftwareRenderer(rendererName: string): boolean {
  return SOFTWARE_RENDERERS.test(rendererName);
}
