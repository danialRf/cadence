const service = Cloud.initializeApp(firebaseConfig),
  auth = Cloud.getAuth(service);
const database = Cloud.initializeFirestore(service, {
  localCache: Cloud.persistentLocalCache({
    tabManager: Cloud.persistentMultipleTabManager(),
  }),
});
const current = auth.authStateReady().then(() => auth.currentUser);
let account,
  statusText = "Connecting…",
  collectionRef,
  listening = false,
  sending = new Set();
function statusLabel() {
  const txt = !navigator.onLine ? "Offline · Changes saved here" : statusText;
  for (const el of document.querySelectorAll(".syncLabel"))
    el.textContent = txt;
}
function accountStatus(text) {
  statusText = text;
  statusLabel();
}
const promptByKey = new Map();
function cloudSync() {
  if (!account || auth.currentUser?.uid !== account.uid) return;
  if (!listening) {
    listening = true;
    for (const [name, id] of courseKeys) promptByKey.set(id, name);
    collectionRef = Cloud.collection(
      database,
      "users",
      account.uid,
      "attempts",
    );
    Cloud.onSnapshot(
      collectionRef,
      { includeMetadataChanges: true },
      async (snap) => {
        if (auth.currentUser?.uid !== account.uid) return;
        let changed = false;
        for (const ch of snap.docChanges()) {
          const id = Number(ch.doc.id),
            data = ch.doc.data(),
            prompt = promptByKey.get(data.item);
          if (!prompt || !Number.isSafeInteger(id) || pending[id]) continue;
          if (ch.type === "removed") {
            if (book[id]) {
              delete book[id];
              changed = true;
              await disk("audio", "delete", id);
            }
          } else if (!book[id]) {
            book[id] = {
              id,
              date: data.date,
              prompt,
              score: data.score,
              detail: [],
              syncedOnly: true,
            };
            changed = true;
          }
        }
        if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) {
          const ids = new Set(snap.docs.map((d) => d.id));
          for (const id of Object.keys(book))
            if (
              !pending[id] &&
              courseKeys.has(book[id].prompt) &&
              !ids.has(id)
            ) {
              delete book[id];
              changed = true;
              await disk("audio", "delete", Number(id));
            }
        }
        if (changed) {
          await persist();
          await sync();
          if (!stream && !busy && !modal.open && tab && !inScene() && !lessonAudio) render();
        }
        accountStatus(
          snap.metadata.hasPendingWrites || Object.keys(pending).length
            ? "Sync pending"
            : snap.metadata.fromCache
              ? "Waiting for connection"
              : "Up to date",
        );
      },
      () => {
        listening = false;
        accountStatus("Sync paused · Sign in again or retry");
      },
    );
  }
  for (const [id, entry] of Object.entries(pending)) {
    if (sending.has(id)) continue;
    sending.add(id);
    accountStatus("Sync pending");
    const ref = Cloud.doc(collectionRef, id);
    (entry === null ? Cloud.deleteDoc(ref) : Cloud.setDoc(ref, entry))
      .then(async () => {
        sending.delete(id);
        if (pending[id] === entry) {
          delete pending[id];
          await persist();
        }
        if (Object.keys(pending).length) cloudSync();
        else accountStatus("Up to date");
      })
      .catch(() => {
        sending.delete(id);
        accountStatus("Saved here · Sync needs attention");
      });
  }
  statusLabel();
}
function queueScore(row) {
  const item = courseKeys.get(row.prompt);
  if (account && item)
    pending[row.id] = { item, date: row.date, score: row.score };
}
window.addEventListener("online", () => {
  statusLabel();
  cloudSync();
});
window.addEventListener("offline", statusLabel);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && account) cloudSync();
});
function accountPanel() {
  if (account)
    return (
      "<h2>" +
      esc(account.email) +
      '</h2><p class="syncLabel" role="status"></p><p>Lesson scores and practice dates sync automatically. Audio, voice signatures, custom practice and detailed sound feedback stay here.</p>' +
      btn("retrySync", "Sync now", "outline") +
      btn("logout", "Sign out", "bare")
    );
  return (
    '<h2>Practice across devices</h2><p>Sign in on both devices to sync lesson scores and practice dates. Your local profile stays separate.</p><form id="loginForm"><label>Email<input type="email" name="email" required autocomplete="email"></label><label>Password<input type="password" name="password" required minlength="6" autocomplete="current-password"></label><button class="primary" type="submit">Sign in</button><button type="submit" value="new" class="outline">Create account</button></form>' +
    btn("resetPassword", "Reset password", "bare") +
    '<p id="loginMessage" role="status"></p><hr>'
  );
}
function wireAccount() {
  statusLabel();
  const f = document.querySelector("#loginForm");
  if (!f) return;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const msg = document.querySelector("#loginMessage");
    if (!navigator.onLine) {
      msg.textContent = "Connect to the internet to sign in.";
      return;
    }
    msg.textContent = "Connecting…";
    const register = e.submitter?.value === "new";
    try {
      await (
        register
          ? Cloud.createUserWithEmailAndPassword
          : Cloud.signInWithEmailAndPassword
      )(auth, f.elements.email.value.trim(), f.elements.password.value);
      location.reload();
    } catch (err) {
      msg.textContent =
        err.code === "auth/email-already-in-use"
          ? "Account already exists. Sign in instead."
          : err.code === "auth/invalid-credential"
            ? "Check your email and password."
            : "Could not continue. " + (err.code || "Check your connection.");
    }
  };
}
async function accountAction(action) {
  if (action === "retrySync") {
    cloudSync();
    return;
  }
  if (action === "logout") {
    if (
      Object.keys(pending).length &&
      !confirm(
        "Unsynced attempts will stay here until you sign back in. Sign out?",
      )
    )
      return;
    await Cloud.signOut(auth);
    location.reload();
  }
  if (action === "resetPassword") {
    const field = document.querySelector("#loginForm").elements.email;
    if (!field.reportValidity()) return;
    const msg = document.querySelector("#loginMessage");
    try {
      await Cloud.sendPasswordResetEmail(auth, field.value.trim());
      msg.textContent = "If an account exists, check your inbox.";
    } catch {
      msg.textContent = "Could not request reset. Check your connection.";
    }
  }
}
