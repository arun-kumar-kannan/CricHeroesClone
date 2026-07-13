import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';

const TABS = ['Profile', 'Password', 'Notifications', 'Account'];

export default function Settings() {
  const { user } = useAuth();
  const [tab, setTab] = useState('Profile');
  const [saved, setSaved] = useState(false);

  const notify = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="container narrow">
      <h1>Settings</h1>
      <div className="tabs">
        {TABS.map((t) => <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      {saved && <div className="form-success">Changes saved.</div>}

      {tab === 'Profile' && (
        <form className="auth-form" onSubmit={(e) => { e.preventDefault(); notify(); }}>
          <label>Name<input defaultValue={user.name} /></label>
          <label>Email<input defaultValue={user.email} /></label>
          <Button type="submit">Save changes</Button>
        </form>
      )}

      {tab === 'Password' && (
        <form className="auth-form" onSubmit={(e) => { e.preventDefault(); notify(); }}>
          <label>Current password<input type="password" /></label>
          <label>New password<input type="password" /></label>
          <Button type="submit">Update password</Button>
        </form>
      )}

      {tab === 'Notifications' && (
        <form className="auth-form" onSubmit={(e) => { e.preventDefault(); notify(); }}>
          <label className="checkbox-row"><input type="checkbox" defaultChecked /> Email me on match reminders</label>
          <label className="checkbox-row"><input type="checkbox" defaultChecked /> Push notifications for milestones</label>
          <label className="checkbox-row"><input type="checkbox" /> Email me on join requests</label>
          <Button type="submit">Save preferences</Button>
        </form>
      )}

      {tab === 'Account' && (
        <div className="danger-zone">
          <h3>Deactivate account</h3>
          <p>This hides your profile and stats from other users. Type <strong>DEACTIVATE</strong> to confirm.</p>
          <input placeholder="Type DEACTIVATE to confirm" />
          <Button variant="danger">Deactivate my account</Button>
        </div>
      )}
    </div>
  );
}
