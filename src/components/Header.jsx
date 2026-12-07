import { useAuth } from "../context/AuthContext";

function Header() {
  const { user } = useAuth();
  const displayName = user?.email?.split("@")[0] || "Student";

  return (
    <header className="header">
      <div>
        <h1>Dashboard</h1>
        <p>Welcome back! Here's your academic overview.</p>
      </div>

      <div className="header-profile">
        <div className="profile-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</div>
        <div>
          <strong>{displayName}</strong>
          <p>My Workspace</p>
        </div>
      </div>
    </header>
  );
}

export default Header;
