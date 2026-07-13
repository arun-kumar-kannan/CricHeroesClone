import { useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Avatar from '../../components/common/Avatar';

const seedUsers = [
  { id: 'u1', name: 'Arjun Mehta', email: 'arjun.mehta@example.com', role: 'player', status: 'active' },
  { id: 'u2', name: 'Rohan Iyer', email: 'rohan.iyer@example.com', role: 'teamManager', status: 'active' },
  { id: 'u3', name: 'Priya Sundar', email: 'priya.sundar@example.com', role: 'organizer', status: 'active' },
  { id: 'u4', name: 'Vikram Rao', email: 'vikram.rao@example.com', role: 'scorer', status: 'suspended' },
  { id: 'u5', name: 'Naveen Kumar', email: 'naveen.kumar@example.com', role: 'umpire', status: 'active' },
];

const ROLES = ['player', 'teamManager', 'organizer', 'scorer', 'umpire', 'admin'];

export default function AdminUsers() {
  const [users, setUsers] = useState(seedUsers);
  const [query, setQuery] = useState('');

  const toggleStatus = (id) =>
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u)));

  const changeRole = (id, role) => setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));

  const filtered = users.filter((u) => u.name.toLowerCase().includes(query.toLowerCase()) || u.email.toLowerCase().includes(query.toLowerCase()));

  return (
    <DashboardLayout>
      <h1>Users</h1>
      <input className="admin-search-input" placeholder="Search by name or email…" value={query} onChange={(e) => setQuery(e.target.value)} />

      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th></th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td><Avatar name={u.name} size={30} /></td>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)}>
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </td>
                <td><span className={`badge ${u.status === 'active' ? 'badge-completed' : 'badge-pending'}`}>{u.status}</span></td>
                <td>
                  <button className={u.status === 'active' ? 'link-danger' : 'link-primary'} onClick={() => toggleStatus(u.id)}>
                    {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
