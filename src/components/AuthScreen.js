import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const colors = {
  bg: "#FDF6F0",
  text: "#2D1A0E",
  accent: "#C9874E",
  border: "#e8d9cc",
};

export default function AuthScreen({ onSkip, authError }) {
  const { signup, login } = useAuth();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "signup") {
        await signup(email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(traduireErreur(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: colors.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, color: colors.text, marginBottom: 4 }}>
        lunette
      </div>
      <div style={{ fontSize: 13, color: colors.text, opacity: 0.6, marginBottom: 28 }}>
        {mode === "login" ? "Connectez-vous pour synchroniser vos données" : "Créez votre compte"}
      </div>

      {authError && (
        <div style={{ width: "100%", maxWidth: 320, background: "#fdf0e4", border: "1px solid #e8c9a0", borderRadius: 10, padding: "10px 12px", fontSize: 12, color: colors.text, marginBottom: 12 }}>
          ⚠️ Connexion à Firebase impossible pour le moment. Vérifie ta configuration (.env) ou ta connexion réseau, ou continue sans compte ci-dessous.
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ width: "100%", maxWidth: 320, display: "flex", flexDirection: "column", gap: 12 }}>
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
        />

        {error && <div style={{ color: "#c0504a", fontSize: 12 }}>{error}</div>}

        <button type="submit" disabled={loading} style={primaryBtnStyle}>
          {loading ? "..." : mode === "login" ? "Se connecter" : "Créer mon compte"}
        </button>
      </form>

      <button
        onClick={() => setMode(mode === "login" ? "signup" : "login")}
        style={{ background: "none", border: "none", color: colors.accent, fontSize: 13, marginTop: 16, cursor: "pointer" }}
      >
        {mode === "login" ? "Pas encore de compte ? Créez-en un" : "Déjà un compte ? Connectez-vous"}
      </button>

      <button
        onClick={onSkip}
        style={{ background: "none", border: "none", color: colors.text, opacity: 0.5, fontSize: 12, marginTop: 24, cursor: "pointer" }}
      >
        Continuer sans compte (données stockées uniquement sur cet appareil)
      </button>
    </div>
  );
}

function traduireErreur(code) {
  const map = {
    "auth/email-already-in-use": "Cet email est déjà utilisé.",
    "auth/invalid-email": "Email invalide.",
    "auth/weak-password": "Mot de passe trop court (6 caractères minimum).",
    "auth/user-not-found": "Aucun compte avec cet email.",
    "auth/wrong-password": "Mot de passe incorrect.",
    "auth/invalid-credential": "Email ou mot de passe incorrect.",
  };
  return map[code] || "Une erreur est survenue. Réessayez.";
}

const inputStyle = {
  padding: "12px 14px",
  borderRadius: 12,
  border: `2px solid ${colors.border}`,
  fontSize: 14,
  outline: "none",
  fontFamily: "'DM Sans', sans-serif",
};

const primaryBtnStyle = {
  padding: "12px 14px",
  borderRadius: 12,
  border: "none",
  background: colors.text,
  color: "#fff",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
};
