import Logo from '../components/Logo';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Logo />
        <div className="auth-aside-copy">
          <h2>Your tasks. Your space.</h2>
          <p>
            Plan your day, set priorities and deadlines, and keep track of what is pending, upcoming or
            overdue. Every list is private to your account.
          </p>
          <ul className="auth-points">
            <li>Priorities and due times on every task</li>
            <li>Overdue and upcoming at a glance</li>
            <li>Search and filter in an instant</li>
          </ul>
        </div>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-mobile-logo">
            <Logo />
          </div>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </section>
    </div>
  );
}
