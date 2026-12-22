/* ============================================================
   SALMAN KARIM - website data
   Naya project, app ya file add karne ke liye yahi file edit karo.
   (GitHub par is file ko kholo -> pencil icon -> change -> Commit)
   ============================================================ */
window.SITE = {

  /* ---------- PROJECTS ---------- */
  projects: [
    {
      name: "Liquid Notes",
      desc: "A notes app with a Liquid Glass look, email sign-in, offline storage, cloud sync and an Appearance Studio for custom themes.",
      tags: ["notes", "offline", "cloud sync"],
      files: []   /* example: [{ name: "README.md", url: "projects/liquid-notes/README.md" }] */
    },
    {
      name: "Offline Chat App",
      desc: "A chat app that stores messages in SQLite and answers with a local LLM chatbot, so it works without internet.",
      tags: ["SQLite", "local LLM", "offline"],
      files: []
    },
    {
      name: "Jarvis AI Assistant",
      desc: "A personal AI assistant that answers questions and helps with everyday tasks.",
      tags: ["Python", "AI"],
      files: []
    }
  ],

  /* ---------- APPS (APK downloads) ----------
     APK file ko GitHub repo ke "apps" folder mein upload karo,
     phir apk: "apps/FileName.apk" likho. Jab tak apk khaali hai,
     button par "Coming soon" dikhega. */
  apps: [
    {
      name: "Liquid Notes",
      desc: "Notes app with Liquid Glass design, offline storage and cloud sync.",
      version: "",          /* example: "v1.0" */
      size: "",             /* example: "12 MB" */
      apk: ""               /* example: "apps/LiquidNotes.apk" */
    },
    {
      name: "Offline Chat",
      desc: "Chat app with a local AI chatbot that works without internet.",
      version: "",
      size: "",
      apk: ""
    },
    {
      name: "Jarvis",
      desc: "Personal AI assistant for everyday tasks.",
      version: "",
      size: "",
      apk: ""
    }
  ],

  /* ---------- PUBLIC FILES ----------
     example: { name: "resume.pdf", url: "files/resume.pdf", size: "120 KB" } */
  files: []
};
