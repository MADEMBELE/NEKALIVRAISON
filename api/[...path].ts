import * as admin from 'firebase-admin';
import { createApp } from '../functions/src/app';

const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;

if (!admin.apps.length) {
  if (serviceAccountJson) {
    admin.initializeApp({
      credential: admin.credential.cert(JSON.parse(serviceAccountJson) as admin.ServiceAccount),
    });
  } else {
    // Fonctionne en local avec GOOGLE_APPLICATION_CREDENTIALS.
    admin.initializeApp();
  }
}

const app = createApp({
  db: admin.firestore(),
  secret: (name) => process.env[name] || '',
  param: (name, fallback) => process.env[name] || fallback,
  basePath: '/api',
});

export default app;
