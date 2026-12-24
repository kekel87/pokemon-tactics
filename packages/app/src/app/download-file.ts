/**
 * Télécharge un texte en fichier. Lien attaché au document et URL révoquée plus tard : certains
 * navigateurs (Firefox, Safari) démarrent le téléchargement après le clic, et une URL déjà révoquée
 * donne un fichier vide.
 */
export function downloadTextFile(fileName: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
