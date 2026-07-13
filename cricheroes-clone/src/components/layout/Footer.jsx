export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="brand">
          <span className="brand-mark">CH</span>
          <span className="brand-name">CricHeroes<em>Clone</em></span>
        </div>
        <p>Ball-by-ball scoring and tournament management for local cricket. Built for scorers standing on the boundary with one hand free.</p>
        <div className="site-footer-cols">
          <div>
            <h4>Product</h4>
            <a href="/tournaments">Tournaments</a>
            <a href="/search">Search</a>
          </div>
          <div>
            <h4>Roles</h4>
            <a href="/register">Players</a>
            <a href="/register">Organizers</a>
            <a href="/register">Scorers</a>
          </div>
          <div>
            <h4>Account</h4>
            <a href="/login">Log in</a>
            <a href="/settings">Settings</a>
          </div>
        </div>
      </div>
      <div className="site-footer-bottom">© 2026 CricHeroes Clone — an independent, original scoring platform.</div>
    </footer>
  );
}
