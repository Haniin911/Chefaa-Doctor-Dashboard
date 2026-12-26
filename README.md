<div align="center">

# Chefaa Doctor Dashboard

**One place for doctors to run their clinics, patients, and payments.**

[Live site](https://chefaa-doctor-dashboard.vercel.app) · [Features](#features) · [Screenshots](#screenshots) · [Run it locally](#run-it-locally) · [Backend](https://github.com/SondosAhmed16/shefaa-backend)

<p>
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white">
  <img alt="Redux Toolkit" src="https://img.shields.io/badge/Redux_Toolkit-RTK_Query-764abc?logo=redux&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/API-Node.js_%2B_Express-339933?logo=nodedotjs&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/Database-MongoDB-47a248?logo=mongodb&logoColor=white">
</p>

<img src="docs/home.png" alt="Doctor dashboard home page with daily totals, a weekly chart, and recent activity" width="100%">

</div>

## Overview

Chefaa is the doctor portal of the **Shefaa** healthcare platform. Doctors use it to manage clinics and working hours, see the day's patients, write prescriptions, follow payments, and get AI summaries of their practice. It works on desktop and mobile, and the home page and navigation are available in English and Arabic with a right-to-left layout.

## Features

| Area | What a doctor can do |
| --- | --- |
| **Home** | See clinics, weekly activity charts, and recent activity; add a clinic; switch the home page and navigation between English and Arabic |
| **Schedule** | View working hours and day slots per clinic, including one-week changes to the usual hours |
| **Clinics** | Edit clinic details and opening hours, or delete a clinic |
| **Patients** | Open today's patients, check allergies and chronic conditions, write and update prescriptions, view the previous prescription on follow-ups, and complete appointments |
| **Clinic progress** | Track appointments for one clinic and mark payments as received |
| **Payments** | Review monthly appointments and pay the platform fee |
| **Reviews** | Sort, filter, and remove patient reviews |
| **AI tools** | Chat with an assistant, generate a daily brief, and get a financial analysis with charts, recommendations, and risk flags |
| **Account** | Edit the profile, change the password, manage active sessions, and turn on two-factor authentication |

New doctors sign up with their membership card, and the account is activated after verification.

## Screenshots

All names, figures, and AI text in the dashboard screenshots are sample data.

<table>
<tr>
<td width="50%"><img src="docs/patients.png" alt="Patient list beside a patient profile"><br><b>Today's patients</b></td>
<td width="50%"><img src="docs/schedule.png" alt="Weekly calendar with day slots for two clinics"><br><b>Clinic schedule</b></td>
</tr>
<tr>
<td width="50%"><img src="docs/clinic-progress.png" alt="Appointment status chart and cards for one clinic"><br><b>Clinic progress</b></td>
<td width="50%"><img src="docs/payments.png" alt="Monthly revenue and platform fee breakdown"><br><b>Payments</b></td>
</tr>
<tr>
<td width="50%"><img src="docs/reviews.png" alt="Average rating and review list"><br><b>Patient reviews</b></td>
<td width="50%"><img src="docs/home-arabic.png" alt="Home page in Arabic, right to left"><br><b>Arabic layout</b></td>
</tr>
<tr>
<td width="50%"><img src="docs/ai-assistant.png" alt="AI chat with suggested questions"><br><b>AI assistant</b></td>
<td width="50%"><img src="docs/ai-financials.png" alt="Revenue summary, forecast, and trends"><br><b>AI financial analysis</b></td>
</tr>
</table>

<details>
<summary><b>Landing page, sign-in, sign-up, and mobile</b></summary>
<br>

<table>
<tr>
<td width="50%"><img src="docs/welcome.png" alt="Landing page"><br><b>Landing page</b></td>
<td width="50%"><img src="docs/login.png" alt="Sign-in page"><br><b>Sign in</b></td>
</tr>
<tr>
<td width="50%"><img src="docs/signup.png" alt="Sign-up page with membership card upload"><br><b>Create an account</b></td>
<td width="50%"><img src="docs/mobile-home.png" width="260" alt="Home page on a phone"><br><b>Mobile</b></td>
</tr>
</table>

</details>

## Tech stack

- **UI:** React 19, React Router 7, Framer Motion, Lucide icons, custom CSS design tokens
- **State and data:** Redux Toolkit, with RTK Query for caching and tag-based refetching
- **Charts:** Chart.js and custom SVG charts
- **Build and hosting:** Vite 8, Vercel
- **Backend:** Node.js, Express, and MongoDB, in a separate repository: [shefaa-backend](https://github.com/SondosAhmed16/shefaa-backend)

## How it fits together

```mermaid
flowchart LR
  D[Doctor dashboard<br/>this repository] -->|REST + JWT| API[Shefaa API<br/>Node.js + Express]
  A[Admin dashboard] -->|REST + JWT| API
  API --> DB[(MongoDB)]
```

The admin side of the platform is in [Admin_Dashboard](https://github.com/Haniin911/Admin_Dashboard).

## Run it locally

You need Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/Haniin911/Chefaa-Doctor-Dashboard.git
cd Chefaa-Doctor-Dashboard
npm install
npm run dev
```

Open <http://localhost:5173>. The app uses the hosted API at `https://shefaa-backend.vercel.app/api`, so you don't need to run a backend.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## Project structure

```text
src/
├── Pages/        One component per screen
├── PageCss/      Page styles and shared design tokens
├── components/   Dashboard layout, header, splash screen, language context
├── store/        Redux store, auth slice, RTK Query API
├── App.jsx       Routes
└── main.jsx      Entry point
```

## Deployment

The repository is ready for Vercel. `vercel.json` sends every path to `index.html`, so refreshing a page such as `/patients` works. The API accepts requests only from listed websites, so a new domain must be added to `allowedOrigins` in the backend's `index.js`.

## Known limitations

- The messages page and the notification menu show sample data.
- Password reset sends a code, but the page for entering it isn't built yet.
- Google sign-in isn't available on the web API yet.

## Author

**Haneen Shaban**: [GitHub](https://github.com/Haniin911) · [LinkedIn](https://linkedin.com/in/haneen-shaban) · [Portfolio](https://haneen-portfolio-xbza.vercel.app)
