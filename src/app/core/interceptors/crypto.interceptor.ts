import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, map, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';

interface EncryptedEnvelope {
  payload: string;
}

function base64ToBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return buffer;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function importAesKey(base64Key: string): Promise<CryptoKey> {
  const rawBuffer = base64ToBuffer(base64Key);
  return crypto.subtle.importKey('raw', rawBuffer, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

async function encryptPayload(base64Key: string, data: unknown): Promise<string> {
  const key = await importAesKey(base64Key);
  const nonce = new Uint8Array(new ArrayBuffer(12));
  crypto.getRandomValues(nonce);
  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    key,
    plaintext
  );
  const cipherBytes = new Uint8Array(cipherBuffer);
  const combined = new Uint8Array(nonce.length + cipherBytes.length);
  combined.set(nonce, 0);
  combined.set(cipherBytes, nonce.length);
  return bytesToBase64(combined);
}

async function decryptPayload(base64Key: string, encoded: string): Promise<unknown> {
  const key = await importAesKey(base64Key);
  const combinedBuffer = base64ToBuffer(encoded);
  const nonce = combinedBuffer.slice(0, 12);
  const ciphertext = combinedBuffer.slice(12);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: nonce },
    key,
    ciphertext
  );
  const text = new TextDecoder().decode(plainBuffer);
  return JSON.parse(text);
}

export const cryptoInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const payloadKey = auth.currentPayloadKey;

  const isExcluded =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/logout') ||
    req.url.includes('/media/') ||
    req.body instanceof FormData;

  if (!payloadKey || isExcluded) {
    return next(req);
  }

  const shouldEncryptBody =
    (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') &&
    req.body !== null &&
    req.body !== undefined;

  const req$ = shouldEncryptBody
    ? from(encryptPayload(payloadKey, req.body)).pipe(
        map((encrypted) => req.clone({ body: { payload: encrypted } }))
      )
    : from([req]);

  return req$.pipe(
    switchMap((outgoingReq) => next(outgoingReq)),
    switchMap((event) => {
      if (
        event instanceof HttpResponse &&
        event.headers.get('X-Payload-Encrypted') === '1' &&
        event.body &&
        typeof event.body === 'object' &&
        'payload' in event.body
      ) {
        const envelope = event.body as EncryptedEnvelope;
        return from(decryptPayload(payloadKey, envelope.payload)).pipe(
          map((decryptedBody) => event.clone({ body: decryptedBody }))
        );
      }
      return from([event]);
    })
  );
};