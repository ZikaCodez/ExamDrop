# ExamDrop - a Tech Team Project

ExamDrop turns a university exam-schedule PDF into a personal timetable. Upload a schedule, choose your exams, review possible conflicts, and export the dates in the format that works for you.

## Features

- **PDF schedule parsing:** Extracts selectable text from PDFs with PDF.js and uses English OCR with Tesseract.js for scanned pages.
- **Course selection:** Browse all terms or filter by term. Search by course code, course name, day, or room; equivalent course codes are also searchable.
- **Timetable review:** See exams in chronological order, upcoming-exam countdowns, study gaps, building locations, and possible schedule conflicts.
- **Manual corrections:** Add a missing exam and review entries flagged for checking, including their room assignments.
- **PDF export:** Download an A4 timetable in either a dark “Midnight Cobalt” style or an ink-saving “Clean Academic” style. Optionally add a name and registration ID, study-gap labels, and room checkboxes.
- **Calendar export:** Download an `.ics` file for the selected exams or open individual Google Calendar event links. The `.ics` file uses the `Africa/Cairo` time zone and includes reminders 24 hours and one hour before each exam; Google Calendar links create events in Cairo time.
- **Phone wallpaper:** Preview and save a high-resolution timetable wallpaper in light or dark style.
- **Shareable selections:** Copy a link containing the selected exam IDs. On another device, upload the same schedule PDF to restore matching selections.
- **Light and dark app themes:** Choose a theme manually; the initial theme follows the device preference, and the choice is saved in the browser.
- **Quick guide and walkthrough:** Follow the upload guide or get selection-aware help with timetable review, schedule warnings, and your chosen export.

## How to use

1. Upload an exam-schedule PDF for **CCIT — Abu Qir Branch**. After a successful read, the in-app guide responds to your selections and chosen export; reopen it from **Actions → Show guide**.
2. Select courses from the timetable. Use the term tabs and search field to narrow the list.
3. Check the selected timetable for time clashes, same-day exams, room locations, and study gaps. Add a note or correct a room if needed.
4. Choose **Generate Timetable PDF**, **Add to Calendar**, or **Wallpaper PNG** to export your selection.
5. Use **Share Link** to copy a link to your selected exams.

The PDF upload screen supports both text-based and scanned PDFs. Parsing works best with the AASTMT CCIT exam timetable layout, which has day and time rows and Terms 1–8 columns. Other layouts may need manual review. Schedule metadata such as semester, exam duration, and engineering-room notes is inferred from the PDF when available; review parsed entries before relying on them.

## Privacy and saved data

- PDF parsing and file exports run in your browser. The original PDF is not uploaded to an ExamDrop server.
- ExamDrop saves the parsed schedule, selections, and PDF preferences in browser `localStorage` so they remain available on that device. The original PDF file itself is not saved by the app.
- The optional name and registration ID fields for PDF export are also stored with those local preferences.
- Share links contain compressed selected exam IDs, not the PDF. Anyone with the link can see those IDs, and restoring selections requires a PDF that produces matching IDs.
- Google Calendar links open Google Calendar with event details in the URL. Use the downloadable `.ics` file if you prefer not to open those links.
- Clearing this site's browser storage removes the locally saved app data.

## Tech stack

- React 19, TypeScript, and Vite 8
- Tailwind CSS 4 and Base UI, with local shadcn-style UI components
- Zustand with browser storage persistence
- PDF.js for PDF text and page processing; Tesseract.js for OCR fallback
- `@react-pdf/renderer` for PDF generation and `html-to-image` for wallpaper PNGs
- `date-fns` for date calculations, plus locally generated ICS and Google Calendar URLs

## Project structure

The application and its npm configuration live in [`frontend/`](./frontend/).

```text
frontend/
├── public/                 # Static assets and favicon
├── src/
│   ├── components/
│   │   ├── export/         # PDF, calendar, and wallpaper exports
│   │   ├── layout/         # Header, footer, and mobile summary
│   │   ├── selector/       # Search, term filters, and course cards
│   │   ├── timetable/      # Selected exams, conflicts, and study gaps
│   │   ├── ui/             # Reusable UI primitives
│   │   └── upload/         # PDF upload and parsed-entry review
│   ├── hooks/              # PDF upload and device detection
│   ├── lib/
│   │   ├── calendar/       # ICS and Google Calendar event generation
│   │   └── pdf-parser/     # PDF.js extraction, OCR, normalization, dates
│   ├── store/              # Persisted timetable state
│   └── types/              # Exam, schedule, and export types
├── index.html
├── package.json
└── vercel.json
```

## Development

### Requirements

- Node.js `^20.19.0` or `>=22.12.0` (required by Vite 8)
- npm

### Install and run

```sh
cd frontend
npm ci
npm run dev
```

Vite serves the development app at `http://localhost:5000`.

### Available scripts

Run these commands from `frontend/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check the TypeScript project and build the production app into `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run ESLint. |

No environment variables or backend services are required.

## Deployment

The Vercel configuration is in [`frontend/vercel.json`](./frontend/vercel.json). For a Vercel deployment, set the project root directory to `frontend`, use `npm run build` as the build command, and `dist` as the output directory. The configuration provides a single-page-app fallback to `index.html` and long-lived immutable caching for built assets.

## Credits and license

ExamDrop is a [Tech Team Project](https://tech-team.live), developed by [Zika](https://linktr.ee/zikadev).

There is currently no license file in this repository. Public visibility alone does not grant permission to reuse or redistribute the project.
