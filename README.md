# Portfolio AI Pro 2.0

Profesjonalna aplikacja do analizy portfela inwestycyjnego z AI.

## Uruchomienie lokalne

```bash
npm install
npm run dev
```

Otwórz http://localhost:5173

## Deployment na Vercel (zalecane)

1. Wrzuć projekt na GitHub (instrukcja poniżej)
2. Wejdź na https://vercel.com → zaloguj przez GitHub
3. Kliknij "Add New Project" → wybierz to repozytorium
4. Framework: **Vite** (Vercel wykryje automatycznie)
5. Kliknij "Deploy"

Gotowe! Vercel automatycznie obsłuży proxy dla kursów akcji.

## Wrzucanie na GitHub

### Pierwsze wrzucenie:
```bash
cd portfolio-ai-pro-v7
git init
git add .
git commit -m "Portfolio AI Pro 2.0 - initial commit"
git remote add origin https://github.com/TWOJ_LOGIN/portfolio-ai-pro.git
git push -u origin main
```

### Kolejne aktualizacje:
```bash
git add .
git commit -m "opis zmian"
git push
```

## Źródła danych

- **Kursy akcji**: Stooq.com (darmowe, bez API key)
  - GPW Warsaw: PKN.WA, ASB.WA, CBF.WA...
  - US: NVDA, MSFT, GOOGL...
- **Kursy walut**: NBP API (Narodowy Bank Polski)
- **AI Advisor**: Claude API (opcjonalne)
