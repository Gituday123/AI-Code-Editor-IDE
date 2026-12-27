import { applicationDefault, cert, initializeApp } from "firebase-admin";

const credential = process.env.FIREBASE_SERVICE_ACCOUNT
    ? cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
    : applicationDefault()

export const app = initializeApp({ credential })