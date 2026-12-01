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

  const existing = getApps().find(
    app => app.name === ADMIN_APP_NAME
  );

  return existing ?? initializeApp(
    {
      credential: applicationDefault(),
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
