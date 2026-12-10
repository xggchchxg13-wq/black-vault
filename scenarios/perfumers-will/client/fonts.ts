/** Load this case's faces only when the case is opened: Reem Kufi, Aref Ruqaa and GFS Didot (Google Fonts, SIL OFL). */
export function loadFonts() {
  const id = 'pw-fonts';
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@500;700&family=Aref+Ruqaa:wght@400;700&family=GFS+Didot&display=swap';
  document.head.appendChild(link);
}
