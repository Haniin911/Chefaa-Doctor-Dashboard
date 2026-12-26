import LegalLayout from "../components/Legallayout";

/* ⚠️ Replace the [bracketed] placeholders and have a lawyer review before launch. */
const SECTIONS = [
  {
    id: "acceptance",
    title: "Accepting these terms",
    paragraphs: [
      "By creating an account or using Shefaa, you agree to these Terms of Service and to our Privacy Policy. If you don't agree, please don't use the platform.",
    ],
  },
  {
    id: "eligibility",
    title: "Who can use Shefaa",
    paragraphs: ["Shefaa doctor accounts are for licensed medical professionals. To register you must:"],
    list: [
      "Be at least 18 years old.",
      "Hold a valid professional license and an active membership with your medical syndicate.",
      "Provide accurate information and a clear copy of your membership card.",
    ],
  },
  {
    id: "verification",
    title: "Account verification",
    paragraphs: [
      "We review every membership card before an account is activated. You'll get an email once the review is done. We may ask for more documents, and we may decline or deactivate an account if the information can't be verified.",
    ],
  },
  {
    id: "your-account",
    title: "Your account and password",
    paragraphs: [
      "You're responsible for everything that happens under your account. Keep your password private, and tell us right away at [support@yourdomain.com] if you think someone else has access.",
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    paragraphs: ["When using Shefaa, you agree not to:"],
    list: [
      "Provide false or misleading credentials or patient information.",
      "Share your account with anyone else.",
      "Access patient data you have no professional reason to view.",
      "Try to break, overload, or reverse-engineer the platform.",
      "Use Shefaa for anything unlawful.",
    ],
  },
  {
    id: "medical-responsibility",
    title: "Medical responsibility",
    paragraphs: [
      "Shefaa is a tool that helps you manage your practice. It doesn't replace your clinical judgment. You remain fully responsible for the medical decisions, advice, and care you give to your patients.",
      "Shefaa doesn't provide medical advice and isn't meant for emergencies.",
    ],
  },
  {
    id: "your-content",
    title: "Your content",
    paragraphs: [
      "You keep ownership of the documents and information you upload. You give us permission to store and process them only as needed to run the platform and verify your account.",
    ],
  },
  {
    id: "availability",
    title: "Service availability",
    paragraphs: [
      "We work to keep Shefaa running smoothly, but we can't promise it will always be available or error-free. We may update, pause, or change features, and we'll try to give notice of major changes.",
    ],
  },
  {
    id: "termination",
    title: "Suspension and closing your account",
    paragraphs: [
      "You can ask us to close your account at any time. We may suspend or close an account that breaks these terms, puts patients or other users at risk, or can't be verified.",
    ],
  },
  {
    id: "liability",
    title: "Limits of liability",
    paragraphs: [
      "To the extent the law allows, Shefaa isn't liable for indirect or consequential losses arising from your use of the platform. Nothing in these terms limits rights you have under applicable law.",
    ],
  },
  {
    id: "changes",
    title: "Changes to these terms",
    paragraphs: [
      "We may update these terms from time to time. When we make important changes, we'll notify you by email or in the app. Using Shefaa after a change means you accept the new terms.",
    ],
  },
  {
    id: "governing-law",
    title: "Governing law",
    paragraphs: ["These terms are governed by the laws of the Arab Republic of Egypt."],
  },
  {
    id: "contact",
    title: "Contact us",
    paragraphs: ["Questions about these terms? Write to us at [support@yourdomain.com]."],
  },
];

function Terms() {
  return (
    <LegalLayout
      kind="terms"
      title="Terms of Service"
      intro="The ground rules for using Shefaa as a doctor, written to be read."
      updated="[Month DD, YYYY]"
      sections={SECTIONS}
    />
  );
}

export default Terms;