import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";

import {
  getFirebaseAuth,
} from "../lib/firebase/client";

export async function registerCustomer(
  name: string,
  email: string,
  password: string,
) {
  const displayName = name.trim();

  if (!displayName || displayName.length > 100) {
    throw new Error("Invalid customer name");
  }

  if (password.length < 8) {
    throw new Error(
      "Password must contain at least 8 characters"
    );
  }

  const auth = getFirebaseAuth();

  const credential =
    await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password,
    );

  await Promise.allSettled([
    updateProfile(credential.user, {
      displayName,
    }),
    sendEmailVerification(credential.user),
  ]);

  return credential.user;
}

export async function loginCustomer(
  email: string,
  password: string,
) {
  const credential =
    await signInWithEmailAndPassword(
      getFirebaseAuth(),
      email.trim(),
      password,
    );

  return credential.user;
}

export async function logoutCustomer() {
  await signOut(getFirebaseAuth());
}

export async function resetCustomerPassword(
  email: string,
) {
  await sendPasswordResetEmail(
    getFirebaseAuth(),
    email.trim(),
  );
}

export async function getCustomerToken() {
  const user = getFirebaseAuth().currentUser;

  if (!user) {
    throw new Error("Authentication required");
  }

  return user.getIdToken();
}
