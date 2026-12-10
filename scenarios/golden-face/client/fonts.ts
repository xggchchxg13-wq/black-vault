/** Load this case's document faces (Google Fonts, SIL OFL) only when the case is opened, not on every page. */
export function loadFonts() {
  const id = 'gf-fonts';
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IM+Fell+English:ital@0;1&display=swap';
  document.head.appendChild(link);
}
