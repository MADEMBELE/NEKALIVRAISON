import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import { createApp } from './app';

admin.initializeApp();

const SELLER_TOKEN_SECRET = defineSecret('SELLER_TOKEN_SECRET');
const SASPAY_PAYOUT_KEY = defineSecret('SASPAY_PAYOUT_KEY');
const SASPAY_WEBHOOK_SECRET = defineSecret('SASPAY_WEBHOOK_SECRET');
const SASPAY_API_BASE_URL = defineString('SASPAY_API_BASE_URL', { default: 'https://sandbox-api.saspay.me/api/v1' });
const SASPAY_FEE_CHARGE_MODE = defineString('SASPAY_FEE_CHARGE_MODE', { default: 'DEDUCTED' });
const SASPAY_DEV_MODE = defineString('SASPAY_DEV_MODE', { default: 'true' });

export const api = onRequest({
  region: 'europe-west1',
  secrets: [SELLER_TOKEN_SECRET, SASPAY_PAYOUT_KEY, SASPAY_WEBHOOK_SECRET],
}, createApp({
  db: admin.firestore(),
  secret: (name) => {
    if (name === 'SELLER_TOKEN_SECRET') return SELLER_TOKEN_SECRET.value();
    if (name === 'SASPAY_PAYOUT_KEY') return SASPAY_PAYOUT_KEY.value();
    return SASPAY_WEBHOOK_SECRET.value();
  },
  param: (name, fallback) => {
    if (name === 'SASPAY_API_BASE_URL') return SASPAY_API_BASE_URL.value();
    if (name === 'SASPAY_FEE_CHARGE_MODE') return SASPAY_FEE_CHARGE_MODE.value();
    if (name === 'SASPAY_DEV_MODE') return SASPAY_DEV_MODE.value();
    return fallback;
  },
}));
