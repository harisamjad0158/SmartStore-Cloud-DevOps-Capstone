import {
  getApp,
  getApps,
  initializeApp,
} from "firebase/app";

import {
  getAuth,
  connectAuthEmulator,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function getFirebaseApp() {
  for (const [key, value] of Object.entries(firebaseConfig)) {
    if (!value) {
      throw new Error(
        `Missing Firebase configuration: ${key}`
      );
    }
  }

  return getApps().some(app => app.name === "[DEFAULT]")
    ? getApp()
    : initializeApp(firebaseConfig);
}

export function getFirebaseAuth() {
  const emulatorUrl =
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL;

  if (
    emulatorUrl &&
    (
      firebaseConfig.projectId !== "demo-smartstore" ||
      emulatorUrl !== "http://127.0.0.1:9099"
    )
  ) {
    throw new Error("Unsafe Firebase emulator configuration");
  }

  if (
    firebaseConfig.projectId === "demo-smartstore" &&
    !emulatorUrl
  ) {
    throw new Error("Authentication emulator required");
  }

  const auth = getAuth(getFirebaseApp());

  if (emulatorUrl && !auth.emulatorConfig) {
    connectAuthEmulator(auth, emulatorUrl, {
      disableWarnings: true,
    });
  }

  return auth;
}
