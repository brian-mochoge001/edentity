# Edentity mobile app

Expo SDK 58 + Expo Router frontend for the KYC verification service in the
repository root.

## Run

```bash
npm install
npx expo start
```

`expo-camera` is bundled in Expo Go, so the capture flow works without a
development build. A development build is only needed if you add native
modules that Expo Go does not include.

The API URL defaults to `http://localhost:8000` on iOS/web and
`http://10.0.2.2:8000` on the Android emulator. For a physical device, point it
at your computer's LAN address:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000 npx expo start
```

## Flow

- `/` — welcome and privacy overview
- `/document` — automatic front + back capture with ID/license selection and
  torch. A shutter button is not used: the app sends still frames to
  `POST /kyc/document/check` and captures when the side is sharp, readable and
  correctly framed. Blurry, dark, glaring or unreadable frames show an
  adjustment message instead of capturing.
- `/selfie` — front-camera capture with a 3-second hold-still countdown
- `/result` — signed verdict, front/back authenticity, face match, document
  fields, and technical details

The flow state (user id, document type, front/back image URIs, result) is kept
in `src/kyc/session.tsx` so routes do not need to serialize large objects
through URL params. The backend remains stateless and receives both document
sides plus the selfie in one `POST /kyc/process` multipart request.

Expo SDK 58 no longer ships `expo-face-detector`; the selfie screen uses a
guided oval and countdown instead. Face detection and matching remain the
backend's responsibility.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
