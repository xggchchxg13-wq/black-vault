/** Load this case's face (Readex Pro, Google Fonts, SIL OFL) only when the case is opened. */
export function loadFonts() {
  const id = 'or-fonts';
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;600;700&display=swap';
  document.head.appendChild(link);
}
