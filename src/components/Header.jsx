import { Stethoscope } from "lucide-react";

const Header = () => {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&display=swap');

        .signup-header {
          width: 100%;
          padding: 18px 40px;
          display: flex;
          align-items: center;
          background: transparent;
        }

        .logo-wrapper {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .header-icon-container {
          width: 40px;
          height: 40px;
          background: #0f8f7e;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          box-shadow: 0 8px 18px -8px rgba(15, 143, 126, 0.7);
        }

        .brand-text {
          font-family: 'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif;
          font-size: 24px;
          font-weight: 700;
          color: #0a2e2f;
          letter-spacing: -0.02em;
          line-height: 1;
          margin: 0;
        }

        @media (max-width: 640px) {
          .signup-header {
            padding: 14px 18px;
          }
          .header-icon-container {
            width: 36px;
            height: 36px;
          }
          .brand-text {
            font-size: 22px;
          }
        }
      `}</style>

      <header className="signup-header">
        <div className="logo-wrapper">
          <div className="header-icon-container">
            <Stethoscope size={20} strokeWidth={2.2} />
          </div>
          <span className="brand-text">Chefaa</span>
        </div>
      </header>
    </>
  );
};

export default Header;