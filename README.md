# Regjistri Digjital Shkollor — Android

Version mobil (Android) i aplikacionit desktop "Regjistri Digjital Shkollor".

- Punon **plotësisht pa internet**, me të dhënat e ruajtura vetëm brenda telefonit/tabletit (IndexedDB).
- Të dhënat futen duke **importuar** një skedar backup JSON të eksportuar nga aplikacioni desktop
  (Cilësimet → Backup → Eksporto JSON në desktop).
- Ndryshimet e bëra në telefon (tema, nota, shënime) mund të kthehen te desktopi duke eksportuar
  sërish një backup nga vetë telefoni dhe duke e importuar te desktopi.

## Ndërtimi i APK-së

APK-ja ndërtohet automatikisht nga GitHub Actions (`.github/workflows/android.yml`) në çdo push te
`main`, sepse ky sandbox nuk ka qasje në depot Maven/Android që Gradle-i i kërkon. Pas çdo build-i
të suksesshëm, APK-ja gjendet:
- si asset te Release-i `android-latest` i këtij repository-t, ose
- si artefakt i workflow run-it përkatës (skedë "Actions").

## Zhvillim lokal (frontend)

```bash
npm install
npm run dev       # zhvillim si faqe web e zakonshme, në shfletues
npm run build     # ndërton dist/ për Capacitor
```

Projekti nativ Android gjendet te `android/` (i krijuar me `npx cap add android`).
