# NUST Concordia

A student-built demo for ordering food ahead at the NUST Concordia cafes (C1, C2, C3). Pick a cafe, add dishes, pay by EasyPaisa or JazzCash, and collect with a token. Built by [Muhammad Abdullah](https://m-abdullah.me/projects/nust-concordia). Not run by NUST. Payment numbers in the app are samples; no real money moves.

Stack: Vite, React 19, TypeScript, Tailwind CSS v4, Firebase (Auth and Firestore).

## Run it

```
npm install
npm run dev      # http://localhost:3000
npm run build
npm run lint     # type check
```

## Security notes

- Staff access comes only from the `role` field of the user's `users/{uid}` document, which only someone with Firebase console access can set. The app never grants it.
- `firestore.rules` holds the Firestore security rules. Publish them from the Firebase console.
- The "staff screen (demo)" is local sample data and never writes to Firestore.
