# Chefaa Doctor Dashboard

The doctor portal of the **Shefaa** healthcare platform. Doctors use it to manage clinics and working hours, see the day's patients, write prescriptions, follow payments, and get AI summaries of their practice.

**[Open the live site](https://chefaa-doctor-dashboard.vercel.app)**

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-RTK_Query-764abc?logo=redux&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/API-Node.js_%2B_Express-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-47a248?logo=mongodb&logoColor=white)

![Chefaa landing page](docs/welcome.png)

| Sign in | Create an account |
| --- | --- |
| ![Sign-in page](docs/login.png) | ![Sign-up page](docs/signup.png) |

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
