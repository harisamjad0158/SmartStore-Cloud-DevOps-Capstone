import {
  applicationDefault,
  getApps,
  initializeApp,
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const ADMIN_APP_NAME = "smartstore-admin";

export function getFirebaseAdminApp() {
  if (typeof window !== "undefined") {
    throw new Error(
      "Firebase Admin SDK is server-side only"
    );
  }

  const projectId = process.env.GOOGLE_CLOUD_PROJECT;

  if (!projectId) {
    throw new Error("Missing GOOGLE_CLOUD_PROJECT");
  }

  const firestoreHost =
    process.env.FIRESTORE_EMULATOR_HOST;

  const authHost =
    process.env.FIREBASE_AUTH_EMULATOR_HOST;

  const emulatorMode =
    projectId === "demo-smartstore";

  if (
    process.env.K_SERVICE &&
    (emulatorMode || firestoreHost || authHost)
  ) {
    throw new Error("Firebase emulators prohibited on Cloud Run");
  }

  if (emulatorMode) {
    if (
      firestoreHost !== "127.0.0.1:8080" ||
      authHost !== "127.0.0.1:9099" ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS
    ) {
      throw new Error("Unsafe Firebase emulator environment");
    }
  } else if (firestoreHost || authHost) {
    throw new Error("Emulators prohibited for production projects");
  }

  const existing = getApps().find(
    app => app.name === ADMIN_APP_NAME
  );

  return existing ?? initializeApp(
    {
      ...(emulatorMode
        ? {}
        : { credential: applicationDefault() }),
      projectId,
    },
    ADMIN_APP_NAME
  );
}

export function getAdminAuth() {
  return getAuth(getFirebaseAdminApp());
}

export function getAdminFirestore() {
  return getFirestore(getFirebaseAdminApp());
}
