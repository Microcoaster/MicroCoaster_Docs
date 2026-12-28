// Chargé avant le rendu : applique le thème choisi sans éclair de l'autre thème.
(function () {
  // Avec le script, les rubriques du sommaire se replient ; sans lui, tout reste ouvert.
  document.documentElement.classList.add('js');
  try {
    var theme = localStorage.getItem('theme');
    // Sans choix enregistré, le thème suit le réglage de l'appareil.
    if (theme !== 'light' && theme !== 'dark') theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  } catch (e) {
    /* stockage indisponible : thème clair par défaut */
  }
})();
