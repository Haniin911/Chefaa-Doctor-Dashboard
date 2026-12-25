import { Link } from "react-router-dom";
import { ShieldCheck, FileText, ArrowLeft } from "lucide-react";
import Header from "./Header";
import "../PageCss/Legal.css";

/**
 * Shared layout for Terms and Privacy pages.
 *
 * sections: [{ id, title, paragraphs?: string[], list?: string[], after?: string[] }]
 */
function LegalLayout({ kind, title, intro, updated, sections }) {
  const isPrivacy = kind === "privacy";
  const Icon = isPrivacy ? ShieldCheck : FileText;
  const other = isPrivacy
    ? { to: "/terms", label: "Terms of Service" }
    : { to: "/privacy", label: "Privacy Policy" };

  return (
    <div className="legal-page">
      <Header />

      <main className="legal-main">
        <section className="legal-hero">
          <span className="legal-hero-badge">
            <Icon size={14} />
            {isPrivacy ? "Your data" : "Using Shefaa"}
          </span>
          <h1 className="legal-hero-title">{title}</h1>
          <p className="legal-hero-sub">{intro}</p>
          <p className="legal-hero-date">Last updated: {updated}</p>
        </section>

        <div className="legal-body">
          <nav className="legal-toc" aria-label="On this page">
            <p className="legal-toc-title">On this page</p>
            <ol>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="legal-card">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="legal-section">
                <h2>{s.title}</h2>
                {s.paragraphs?.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {s.list && (
                  <ul>
                    {s.list.map((li, i) => (
                      <li key={i}>{li}</li>
                    ))}
                  </ul>
                )}
                {s.after?.map((p, i) => (
                  <p key={`a${i}`}>{p}</p>
                ))}
              </section>
            ))}

            <footer className="legal-footer">
              <Link to="/signup" className="legal-back">
                <ArrowLeft size={16} /> Back to sign up
              </Link>
              <Link to={other.to} className="legal-other">
                {other.label}
              </Link>
            </footer>
          </article>
        </div>
      </main>
    </div>
  );
}

export default LegalLayout;