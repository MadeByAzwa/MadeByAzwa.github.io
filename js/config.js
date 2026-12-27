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
  firebase: {
    apiKey: "AIzaSyDXE8MXCjaITs7shpbIpzAAH7M-Fxtj8Cs",
    authDomain: "azwa-6909f.firebaseapp.com",
    projectId: "azwa-6909f",
    storageBucket: "azwa-6909f.firebasestorage.app",
    messagingSenderId: "724578986025",
    appId: "1:724578986025:web:5c810792076fb7ca319438"
  },

  // WhatsApp alerts for new orders and feedback (free, via CallMeBot).
  // whatsappPhone: your number with country code, no spaces, no 0 after +966.
  // whatsappKey: the API key the CallMeBot bot sends you on WhatsApp.
  // Note: anything here can be read by visitors who view the site's code.
  whatsappPhone: "+966592249696",
  whatsappKey: "",

  // Email alerts for new orders and feedback (free, via web3forms.com).
  // Paste the "Access Key" Web3Forms emails you. Leave "" to turn alerts off.
  notifyKey: "4b0190fc-339b-441f-b207-ed40afb8df81",

  // AzwAI's studio helper (admin panel). Leave aiSiteKey "" for basic mode.
  // To connect it, follow the steps in Admin → AzwAI, then paste the
  // reCAPTCHA Enterprise site key here. It's a public key, not a password.
  aiSiteKey: "6Lf-IFIuAAAAAEn8tw8qYvhqzWuL8fLPJMc-Xe4R",
  aiModel: "gemini-3.5-flash-lite",

  // Admin username. You sign in with just "abdulaziz";
  // behind the scenes Firebase stores it as abdulaziz@admin.azwa
  // (no email is ever sent there). The password is NOT stored here:
  // you set it in Firebase (see README).
  adminUsername: "abdulaziz",
  usernameDomain: "admin.azwa",

  // Full admin login IDs. Must match the list in firestore.rules.
  adminEmails: ["abdulaziz@admin.azwa"]
};
