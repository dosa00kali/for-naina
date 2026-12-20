// ============================================================================
// ONE FILE TO EDIT — Configure notifications, optional MP3 & reply inbox
// ============================================================================
window.SITE_CONFIG = {
  // 1. Optional real song (place song.mp3 inside the same folder as index.html)
  // Leave '' to use the fixed built-in romantic piano / music box melodies.
  // Tip: GitHub Pages is case-sensitive, so keep the filename lowercase: song.mp3
  CUSTOM_SONG_URL: '',

  // 2. Instant phone notification via ntfy.sh (FREE, zero signup!)
  // Change this to a long, random, hard-to-guess topic name (never leave it simple).
  // Subscribe to the exact same topic in the free "ntfy" app on your phone.
  // Example: 'naina-aryan-firstdate-8k3p9v2m7x'
  NTFY_TOPIC: 'naina-aryan-firstdate',

  // 3. Optional permanent email backup via Formspree (https://formspree.io)
  // Recommended so you NEVER lose her reply (free ntfy.sh server cache clears after ~12 hrs).
  // Example: 'https://formspree.io/f/abcd1234'
  FORMSPREE_URL: 'https://formspree.io/f/moewkqlv',

  // 4. Optional permanent real-time cloud history via Firebase Firestore
  // Leave apiKey empty '' if you're using ntfy.sh + Formspree only.
  FIREBASE_CONFIG: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
  },

  // 5. Simple lock screen passcode for reply.html (leave '' to disable)
  // Note: this only hides the screen from casual clicks, not true encryption.
  REPLY_PAGE_PASSCODE: 'masaladosa',
};
