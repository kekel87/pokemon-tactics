import {
  type MapRemark,
  type MapRemarks,
  WORKSHOP_URL,
  type WorkshopMap,
} from "./workshop-contract";

async function ask<Answer>(path: string, options?: RequestInit): Promise<Answer> {
  const response = await fetch(`${WORKSHOP_URL}/${path}`, options);
  if (!response.ok) {
    throw new Error(`${path} : ${response.status}`);
  }
  return (await response.json()) as Answer;
}

export const fetchWorkshopMaps = (): Promise<WorkshopMap[]> => ask("maps");
export const fetchRemarks = (): Promise<MapRemarks> => ask("remarks");
export const workshopMapUrl = (id: string): string => `${WORKSHOP_URL}/maps/${id}.json`;

/** `keepalive`: sent even while the page is closing. */
export const sendRemark = (id: string, text: string): Promise<MapRemark> =>
  ask("remarks", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, text }),
    keepalive: true,
  });
