/** What is wrong with a team, in the one warning style of the team screens. */
export function createTeamNoticeElement<Tag extends "div" | "span">(
  tag: Tag,
  testId: string,
  notice: string | null,
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  element.className = "tb-team-notice";
  element.dataset.testid = testId;
  element.hidden = notice === null;
  element.textContent = notice;
  return element;
}
