// Ein Tipp neben den Dialog schließt ihn
export function initDialoge() {
  for (const d of document.querySelectorAll('dialog'))
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    });
}
