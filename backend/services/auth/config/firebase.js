import { applicationDefault, cert, initializeApp } from "firebase-admin";

// JSON.parse errors quote their input, which would put the private key in the logs
const parseServiceAccount = (value) => {
    try {
        return JSON.parse(value)
    } catch {
        throw new Error("FIREBASE_SERVICE_ACCOUNT is not valid JSON: paste the whole service account file")
    }
}

const credential = process.env.FIREBASE_SERVICE_ACCOUNT
    ? cert(parseServiceAccount(process.env.FIREBASE_SERVICE_ACCOUNT))
    : applicationDefault()

export const app = initializeApp({ credential })
