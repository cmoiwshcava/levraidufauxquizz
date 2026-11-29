/* Configuration du site.

   firebaseUrl : adresse de la Realtime Database Firebase (voir README.md).
   On peut en donner une seule ou une liste : le site essaie chaque adresse
   au chargement et garde la première qui répond.
   L'adresse exacte s'affiche en haut de l'onglet « Données » de Realtime Database.

   Laisse vide ("") pour le mode local : les réponses restent dans le navigateur du PC. */
window.QUIZ_CONFIG = {
  firebaseUrl: [
    "https://levraidufaux-9c967-default-rtdb.europe-west1.firebasedatabase.app",
    "https://levraidufaux-9c967-default-rtdb.firebaseio.com",
    "https://levraidufaux-9c967-default-rtdb.asia-southeast1.firebasedatabase.app"
  ]
};
