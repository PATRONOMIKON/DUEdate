import { Link } from 'react-router-dom';

export default function AuthLayout({ title, subtitle, children, footer, footerLink, footerText }) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link to="/login" className="auth-brand" aria-label="DUEdate home">DUEdate<span>.</span></Link>
        <p className="auth-eyebrow">STUDENT PLANNER</p>
        <h1 id="auth-title">{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
        <p className="auth-footer">{footer} <Link to={footerLink}>{footerText}</Link></p>
        <p className="auth-security-note">Your session is protected with secure, HttpOnly cookies.</p>
      </section>
    </main>
  );
}
