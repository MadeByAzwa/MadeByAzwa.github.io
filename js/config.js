/* =========================================================
   AZWA — site settings
   ---------------------------------------------------------
   While "firebase" is null the site runs in DEMO MODE:
   orders, feedback and colours are saved only in the browser
   you're using, and the admin panel opens without a login.
   Good for trying things out, NOT for real customers.

   To go live, follow "Orders, feedback and the admin panel"
   in README.md, then paste your Firebase settings below.
   ========================================================= */
window.AZWA_CONFIG = {
  // Paste the firebaseConfig object from the Firebase console here, e.g.
  // firebase: {
  //   apiKey: "AIza...",
  //   authDomain: "your-project.firebaseapp.com",
  //   projectId: "your-project",
  //   appId: "1:123:web:abc"
  // },
  firebase: null,

  // Admin username. You sign in with just "abdulaziz";
  // behind the scenes Firebase stores it as abdulaziz@admin.azwa
  // (no email is ever sent there). The password is NOT stored here:
  // you set it in Firebase (see README).
  adminUsername: "abdulaziz",
  usernameDomain: "admin.azwa",

  // Full admin login IDs. Must match the list in firestore.rules.
  adminEmails: ["abdulaziz@admin.azwa"]
};
