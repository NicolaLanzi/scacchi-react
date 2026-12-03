# ♟️ Scacchi React

Un gioco di scacchi completo, eseguibile interamente nel browser, scritto con **React 19**, **Vite** e un motore scacchistico sviluppato da zero in **JavaScript**. L'interfaccia, i testi e la notazione sono in italiano.

Nessuna libreria scacchistica esterna, nessun backend: tutte le regole, il computer e l'orologio girano lato client.

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-81b64c.svg)](LICENSE)
[![Deploy](https://img.shields.io/badge/demo-GitHub%20Pages-81b64c)](https://nicolalanzi.github.io/scacchi-react/)

---

## Indice

- [Demo](#demo)
- [Funzionalità](#funzionalità)
- [Come si gioca](#come-si-gioca)
- [Modalità di gioco](#modalità-di-gioco)
- [Livelli del computer](#livelli-del-computer)
- [Controlli di tempo](#controlli-di-tempo)
- [Download e installazione](#download-e-installazione)
- [Script disponibili](#script-disponibili)
- [Build e deploy](#build-e-deploy)
- [Architettura del progetto](#architettura-del-progetto)
- [Il motore scacchistico](#il-motore-scacchistico)
- [Il motore del computer](#il-motore-del-computer)
- [Compatibilità](#compatibilità)
- [Risoluzione dei problemi](#risoluzione-dei-problemi)
- [Crediti e attribuzioni](#crediti-e-attribuzioni)
- [Licenza](#licenza)

---

## Demo

La versione pubblicata è disponibile su GitHub Pages:

**https://nicolalanzi.github.io/scacchi-react/**

> Se la demo non è ancora attiva, la prima esecuzione del workflow **Deploy to GitHub Pages** potrebbe essere in corso. Puoi controllare nella scheda **Actions** del repository.

---

## Funzionalità

### Regole e motore

- Regole **FIDE** complete: arrocco (corto e lungo), en passant, promozione, scacco, scacco matto e stallo.
- Rilevamento automatico di patta per:
  - triplice ripetizione della posizione;
  - regola delle 50 mosse;
  - materiale insufficiente (re contro re, re e alfiere/cavallo contro re, alfieri dello stesso colore).
- Notazione algebrica **SAN** con disambiguazione corretta dei pezzi.
- Posizioni rappresentate tramite **FEN** e generazione del **PGN** della partita.
- Generazione delle mosse validata con **perft** fino alla profondità 4 dalla posizione iniziale e alla profondità 3 da posizioni di riferimento (Kiwipete e altre).

### Interfaccia

- Scacchiera responsive con **drag & drop** e selezione tramite clic.
- Evidenziazione di:
  - mosse legali (punti e anelli per le catture);
  - ultima mossa;
  - pezzo selezionato;
  - re sotto scacco.
- Animazione della mossa, promozione con scelta del pezzo, rotazione della scacchiera.
- Cronologia completa in notazione algebrica, navigabile clic per clic.
- Annulla / ripeti, anche con le frecce `←` e `→` della tastiera.
- Orologio da torneo con incremento, avviso di tempo basso e sconfitta per tempo scaduto.
- Pezzi catturati e differenza di materiale mostrati accanto a ciascun giocatore.
- Pulsanti per abbandonare, offrire la patta (in modalità locale) e copiare il PGN.
- Suoni sintetizzati in tempo reale con **WebAudio**: nessun file audio da caricare.
- Layout scuro responsive, ispirato all'estetica di Chess.com.
- Preferenze di gioco e stato dell'audio salvati in `localStorage`.

### Computer

- Quattro livelli di difficoltà (Facile, Medio, Difficile, Esperto).
- Ricerca **negamax con alpha-beta pruning** e **quiescenza**.
- Valutazione posizionale con tabelle PST, struttura pedonale, pedoni passati, coppia di alfieri, colonne aperte e fase di finale.
- Ricerca eseguita in un **Web Worker**, così l'interfaccia non si blocca mai.
- Fallback sincrono per gli ambienti che non supportano i Web Worker.

---

## Come si gioca

1. Apri l'applicazione e scegli **modalità**, **colore**, **difficoltà** e **tempo**.
2. Premi **Inizia partita**.
3. Muovi un pezzo in uno di questi due modi:
   - **trascinalo** con il mouse o con il dito sulla casella di destinazione;
   - **clicca** il pezzo e poi la casella di destinazione.
4. Le mosse legali sono evidenziate automaticamente. Le catture sono indicate con un anello.
5. Quando un pedone raggiunge l'ultima traversa, scegli il pezzo in cui promuovere.
6. Usa il pannello laterale per:
   - **Annulla** / **Ripeti** una mossa;
   - **Ruota** la scacchiera;
   - **Nuova** partita;
   - **Copia PGN**;
   - **Arrenditi**;
   - **Patta** (solo due giocatori).
7. Clicca una mossa nella cronologia per rivedere la posizione; premi **Torna al presente** per riprendere.

### Scorciatoie da tastiera

| Tasto | Azione |
| --- | --- |
| `←` | Annulla l'ultima mossa |
| `→` | Ripeti la mossa annullata |
| `Esc` | Deseleziona il pezzo / chiude la finestra attiva |

---

## Modalità di gioco

| Modalità | Descrizione |
| --- | --- |
| **Contro il computer** | Sfida l'IA. Puoi scegliere Bianco, Nero o colore casuale. Il computer muove automaticamente. |
| **Due giocatori** | Due persone giocano sullo stesso dispositivo, alternandosi. È disponibile anche la patta d'accordo. |

---

## Livelli del computer

| Livello | Profondità | Tempo di ricerca | Elo indicativo | Casualità |
| --- | --- | --- | --- | --- |
| **Facile** | 1 | 500 ms | ~800 | Alta |
| **Medio** | 2 | 1,2 s | ~1200 | Media |
| **Difficile** | 3 | 2,2 s | ~1600 | Bassa |
| **Esperto** | 4 | 4 s | ~2000 | Nessuna |

I valori Elo sono indicativi: servono a comunicare la difficoltà percepita, non sono il risultato di una calibrazione ufficiale.

---

## Controlli di tempo

| Controllo | Tempo base | Incremento |
| --- | --- | --- |
| Senza limite | ∞ | — |
| 3 + 2 | 3 minuti | +2 s a mossa |
| 5 + 0 | 5 minuti | — |
| 10 + 0 | 10 minuti | — |
| 15 + 10 | 15 minuti | +10 s a mossa |
| 30 + 0 | 30 minuti | — |

L'incremento viene aggiunto al giocatore dopo ogni sua mossa. Quando il tempo scende sotto i 20 secondi il cronometro cambia aspetto; sotto i 10 secondi diventa critico. Allo scadere del tempo la partita termina immediatamente.

---

## Download e installazione

### Requisiti

- **Node.js 20.19+** oppure **22.12+** (consigliato Node 22 LTS o superiore);
- **npm** (incluso con Node.js);
- un browser moderno con supporto a ES modules e Web Worker.

Verifica la versione installata:

```bash
node --version
npm --version
```

### Opzione 1 — Clona il repository

```bash
git clone https://github.com/NicolaLanzi/scacchi-react.git
cd scacchi-react
npm install
npm run dev
```

### Opzione 2 — Scarica lo ZIP

1. Apri la pagina GitHub del repository.
2. Clicca **Code → Download ZIP**.
3. Estrai l'archivio e apri il terminale nella cartella estratta.
4. Esegui:

```bash
npm install
npm run dev
```

### Avvio in sviluppo

```bash
npm run dev
```

Vite mostrerà un indirizzo simile a:

```text
http://localhost:5173/
```

Aprilo nel browser. Le modifiche ai file vengono ricaricate automaticamente.

### Build di produzione

```bash
npm run build
npm run preview
```

La build viene generata nella cartella `dist/`. Il comando `preview` avvia un server locale per verificarla.

---

## Script disponibili

| Comando | Descrizione |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo Vite con hot reload. |
| `npm run build` | Crea la build ottimizzata in `dist/`. |
| `npm run preview` | Serve localmente la build di produzione. |
| `npm run lint` | Esegue il controllo statico con **oxlint**. |
| `node scripts/perft.mjs` | Verifica la correttezza della generazione delle mosse. |
| `node scripts/ai-test.mjs` | Esegue una prova rapida del motore del computer. |

Esempio di output dei test del motore:

```text
OK   start depth 1: 20 (atteso 20)
OK   start depth 2: 400 (atteso 400)
OK   start depth 3: 8902 (atteso 8902)
OK   start depth 4: 197281 (atteso 197281)
OK   kiwipete depth 1: 48 (atteso 48)
...
```

---

## Build e deploy

### GitHub Pages (automatico)

Il repository include il workflow `.github/workflows/deploy.yml`. A ogni push sul branch `main`:

1. le dipendenze vengono installate con `npm ci`;
2. viene eseguita la build;
3. la cartella `dist/` viene pubblicata su GitHub Pages.

Per abilitarlo manualmente: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### Deploy su Netlify, Vercel o Cloudflare Pages

La build è un sito statico. Usa questi parametri:

| Parametro | Valore |
| --- | --- |
| Comando di build | `npm run build` |
| Directory di output | `dist` |
| Versione Node | 22 |

### Deploy su un server qualsiasi

Copia il contenuto di `dist/` nella root pubblica del tuo server web. Non serve alcun backend.

---

## Architettura del progetto

```text
scacchi-react/
├─ .github/
│  └─ workflows/
│     └─ deploy.yml          Deploy automatico su GitHub Pages
├─ public/
│  └─ favicon.svg
├─ scripts/
│  ├─ perft.mjs              Validazione della generazione delle mosse
│  └─ ai-test.mjs            Test rapido del motore del computer
├─ src/
│  ├─ assets/
│  │  ├─ brand/              Logotipo, pedone e wallpaper (Chess.com)
│  │  └─ pieces/             Pezzi SVG (set Cburnett)
│  ├─ chess/
│  │  ├─ engine.js           Regole, mosse legali, FEN, SAN, stato partita
│  │  ├─ ai.js               Valutazione e ricerca negamax
│  │  ├─ ai.worker.js        Worker che esegue la ricerca
│  │  ├─ settings.js         Controlli di tempo e impostazioni
│  │  └─ sound.js            Suoni sintetizzati con WebAudio
│  ├─ components/
│  │  ├─ Board.jsx           Scacchiera, drag & drop e animazioni
│  │  ├─ PlayerCard.jsx      Giocatore, orologio e pezzi catturati
│  │  ├─ MoveList.jsx        Cronologia in notazione algebrica
│  │  ├─ Modals.jsx          Nuova partita, risultato, promozione, conferme
│  │  ├─ Pieces.jsx          Mappa dei pezzi SVG
│  │  └─ Icons.jsx           Icone dell'interfaccia
│  ├─ hooks/
│  │  └─ useChessClock.js    Orologio con incremento e timeout
│  ├─ App.jsx                Stato della partita e orchestrazione UI
│  ├─ index.css              Stile dell'applicazione
│  └─ main.jsx               Entry point React
├─ index.html
├─ package.json
└─ vite.config.js
```

### Flusso dei dati

1. `App.jsx` mantiene una **timeline** di stati: ogni voce contiene la posizione risultante, la mossa e il SAN.
2. `engine.js` genera le mosse legali e applica le mosse in modo immutabile.
3. Il worker riceve la posizione in **FEN** e restituisce la mossa scelta dall'IA.
4. La UI legge dalla timeline: navigare la cronologia significa semplicemente spostare un cursore.
5. L'orologio è gestito dall'hook `useChessClock`, indipendente dal motore.

### Convenzione della scacchiera

- Indice `0` = `a8`, indice `63` = `h1`.
- I pezzi sono rappresentati dai caratteri FEN: `K`, `Q`, `R`, `B`, `N`, `P` per il bianco e minuscole per il nero.
- Le posizioni sono serializzate in FEN; la chiave per la triplice ripetizione usa i primi quattro campi del FEN (posizione, tratto, arrocchi, en passant).

---

## Il motore scacchistico

Il file `src/chess/engine.js` è indipendente da React e può essere usato anche in Node.js.

Funzioni principali:

| Funzione | Scopo |
| --- | --- |
| `parseFen(fen)` / `toFen(state)` | Conversione tra FEN e stato interno. |
| `generatePseudoMoves(state)` | Mosse pseudo-legali, incluse promozioni, arrocco ed en passant. |
| `getLegalMoves(state)` | Filtra le mosse che non lasciano il re sotto scacco. |
| `applyMove(state, move)` | Applica una mossa e restituisce un nuovo stato. |
| `isInCheck(state, color)` | Verifica lo scacco. |
| `getGameStatus(state, repetition)` | Determina matto, stallo, patta e mosse legali. |
| `moveToSan(state, move)` | Converte una mossa in notazione algebrica. |
| `positionKey(state)` | Chiave per la triplice ripetizione. |

Validazione con perft:

| Posizione | Profondità testate |
| --- | --- |
| Posizione iniziale | 1, 2, 3, 4 |
| Kiwipete | 1, 2, 3 |
| Position 3 | 1, 2, 3, 4 |
| Position 4 | 1, 2, 3 |
| Position 5 | 1, 2, 3 |

Tutti i valori attesi sono rispettati. Questo copre arrocco, en passant, promozioni, scacco e mosse di re.

---

## Il motore del computer

`src/chess/ai.js` implementa:

- **Negamax** con **alpha-beta pruning**.
- **Quiescenza** per evitare l'effetto orizzonte sulle catture.
- **Ordinamento delle mosse** (catture, promozioni, arrocco) per migliorare il pruning.
- **Iterative deepening** con limite di tempo.
- **Valutazione** con:
  - valori materiali classici (pedone 100, cavallo 320, alfiere 330, torre 500, donna 900);
  - tabelle posizionali per ogni pezzo;
  - bonus per pedoni passati, pedoni centrali, coppia di alfieri;
  - penalità per pedoni doppi e isolati;
  - bonus per torri su colonne aperte o semiaperte;
  - tabella del re distinta per mediogioco e finale.
- **Livelli di casualità** per rendere i livelli bassi meno prevedibili.
- Riconoscimento del matto forzato.

La ricerca gira in `ai.worker.js`; se i Web Worker non sono disponibili, l'app usa un fallback sincrono.

---

## Compatibilità

- Chrome, Edge, Firefox e Safari recenti.
- Desktop, tablet e smartphone.
- Richiede JavaScript abilitato.
- I Web Worker sono consigliati ma non obbligatori.
- L'audio richiede un'interazione iniziale dell'utente (policy dei browser); per questo viene sbloccato al primo tocco o clic.

---

## Risoluzione dei problemi

### `npm install` fallisce

Controlla di usare una versione di Node compatibile:

```bash
node --version
```

Con Node 20 serve la versione **20.19 o superiore**; con Node 22 serve la **22.12 o superiore**. In alternativa usa Node 24.

### La pagina è bianca dopo il deploy

Se pubblichi su GitHub Pages in un sottopercorso, assicurati che la build usi il `base` corretto. Il file `vite.config.js` imposta automaticamente `/scacchi-react/` quando rileva GitHub Actions. Se rinomini il repository, aggiorna quel valore.

### Il computer non muove

- Verifica che sia il turno del computer.
- Attendi il tempo di ricerca del livello scelto.
- Controlla la console del browser per eventuali errori del Web Worker.
- In caso di problemi, l'app dovrebbe passare automaticamente al fallback sincrono.

### L'orologio non parte

L'orologio parte solo dopo **Inizia partita** e si mette in pausa quando:
- la modale di nuova partita è aperta;
- la partita è finita;
- stai rivedendo una posizione precedente;
- è aperta una conferma o la promozione.

### Il PGN non viene copiato

Alcuni browser richiedono il permesso per gli appunti o un contesto sicuro (`https://` o `localhost`). L'app tenta un fallback tramite `document.execCommand('copy')`; se anche questo fallisce, controlla i permessi del browser.

---

## Crediti e attribuzioni

### Assets visivi — Chess.com

Il logotipo, l'immagine del pedone e lo sfondo presenti in `src/assets/brand/` sono **asset grafici di Chess.com**, forniti dall'utente per questo progetto e utilizzati esclusivamente a scopo **dimostrativo ed educativo**.

- **Chess.com** e il relativo marchio appartengono ai rispettivi titolari.
- Tutti i diritti sugli asset restano dei legittimi proprietari.
- Questo progetto **non è affiliato, sponsorizzato, approvato o gestito da Chess.com**.
- Se sei un rappresentante di Chess.com e desideri la rimozione o la modifica degli asset, apri una issue nel repository: il contenuto verrà rimosso tempestivamente.

Un ringraziamento a **Chess.com** per l'ispirazione estetica e per gli asset grafici utilizzati nella demo.

### Pezzi degli scacchi — Cburnett

I dodici file SVG in `src/assets/pieces/` sono il set **Cburnett**, creato da **Colin M.L. Burnett**, distribuito con licenza [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

- Fonte: [SVG chess pieces — Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces)
- Autore: Colin M.L. Burnett
- Licenza: CC BY-SA 3.0

### Altro

- **Motore scacchistico** e **motore del computer**: codice originale scritto per questo progetto, senza librerie scacchistiche esterne.
- **Suoni**: sintetizzati in tempo reale con la Web Audio API.
- **Icone dell'interfaccia**: SVG originali in `src/components/Icons.jsx`.
- **React**, **Vite** e **oxlint**: progetti open source dei rispettivi autori.

---

## Licenza

Il **codice sorgente** di questo progetto è rilasciato con licenza [MIT](LICENSE).

Gli **asset grafici di Chess.com** non sono coperti dalla licenza MIT e restano di proprietà dei rispettivi titolari. I **pezzi Cburnett** restano soggetti alla licenza CC BY-SA 3.0.

---

Realizzato con ♟️ e React da [Nicola Lanzi](https://github.com/NicolaLanzi).
