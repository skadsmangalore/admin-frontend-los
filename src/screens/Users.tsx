import { useState } from 'react'
import { USERS, ROLES } from '../data'

const STATUS_COLOR: Record<string, string> = {
  Active: '#22c55e',
  Locked: '#f0455f',
  Inactive: '#6a8298',
}

type User = typeof USERS[0]
type Role = typeof ROLES[0]

const ALL_PERMISSIONS = [
  'LOAN_VIEW', 'LOAN_CREATE', 'LOAN_APPROVE_L1', 'LOAN_APPROVE_L2',
  'CUSTOMER_VIEW', 'CUSTOMER_KYC', 'DOC_UPLOAD', 'DOC_VERIFY',
  'APPRAISAL_SUBMIT', 'SANCTION_GENERATE', 'DISBURSEMENT_INITIATE',
  'REPORT_VIEW', 'REPORT_EXPORT', 'USER_MANAGE', 'ROLE_MANAGE',
  'AUDIT_VIEW', 'SYSTEM_CONFIG',
]

const BRANCHES = ['Mumbai Main', 'Delhi Branch', 'Bangalore Branch', 'Chennai Branch', 'Hyderabad Branch', 'Ahmedabad Branch', 'Pune Branch']

export default function Users() {
  const [users, setUsers] = useState<User[]>(USERS)
  const [roles, setRoles] = useState<Role[]>(ROLES)
  const [selected, setSelected] = useState<string | null>('U001')
  const [tab, setTab] = useState<'users' | 'roles'>('users')
  const [showAddUser, setShowAddUser] = useState(false)
  const [showAddRole, setShowAddRole] = useState(false)

  const [userForm, setUserForm] = useState({
    name: '', email: '', username: '', role: 'Loan Officer', branch: BRANCHES[0], status: 'Active', password: '',
  })
  const [roleForm, setRoleForm] = useState({
    name: '', description: '', selectedPermissions: [] as string[],
  })

  function addUser(e: React.FormEvent) {
    e.preventDefault()
    const newUser: User = {
      id: `U${String(users.length + 1).padStart(3, '0')}`,
      name: userForm.name,
      email: userForm.email,
      username: userForm.username || userForm.email.split('@')[0],
      role: userForm.role,
      branch: userForm.branch,
      status: userForm.status as 'Active' | 'Inactive' | 'Locked',
      lastLogin: '—',
    }
    setUsers(prev => [...prev, newUser])
    setShowAddUser(false)
    setUserForm({ name: '', email: '', username: '', role: 'Loan Officer', branch: BRANCHES[0], status: 'Active', password: '' })
  }

  function addRole(e: React.FormEvent) {
    e.preventDefault()
    const newRole: Role = {
      id: `R${String(roles.length + 1).padStart(3, '0')}`,
      name: roleForm.name,
      description: roleForm.description,
      permissions: roleForm.selectedPermissions.length,
      users: 0,
    }
    setRoles(prev => [...prev, newRole])
    setShowAddRole(false)
    setRoleForm({ name: '', description: '', selectedPermissions: [] })
  }

  function togglePermission(perm: string) {
    setRoleForm(prev => ({
      ...prev,
      selectedPermissions: prev.selectedPermissions.includes(perm)
        ? prev.selectedPermissions.filter(p => p !== perm)
        : [...prev.selectedPermissions, perm],
    }))
  }

  const detail = users.find(u => u.id === selected)

  if (tab === 'roles') {
    return (
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          {(['users', 'roles'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-3 py-1.5 text-[10px] font-mono rounded capitalize"
              style={{
                background: tab === t ? '#5ba3ff22' : '#0e1520',
                color: tab === t ? '#5ba3ff' : '#6a8298',
                border: `1px solid ${tab === t ? '#5ba3ff44' : '#1a2030'}`,
              }}
            >
              {t === 'users' ? `Users (${users.length})` : `Roles (${roles.length})`}
            </button>
          ))}
          <button onClick={() => setShowAddRole(true)} className="ml-auto px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#5ba3ff', color: '#000', fontWeight: 600 }}>
            + Create Role
          </button>
        </div>

        {showAddRole && (
          <form onSubmit={addRole} className="rounded-lg p-5 space-y-4" style={{ background: '#0e1520', border: '1px solid #1c9be844' }}>
            <div className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>Create New Role</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Role Name</label>
                <input
                  required
                  className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                  style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                  placeholder="e.g. Senior Credit Analyst"
                  value={roleForm.name}
                  onChange={e => setRoleForm(p => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Description</label>
                <input
                  className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                  style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                  placeholder="Brief description"
                  value={roleForm.description}
                  onChange={e => setRoleForm(p => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="block text-[9px] font-mono uppercase mb-2" style={{ color: '#3a5060' }}>Permissions ({roleForm.selectedPermissions.length} selected)</label>
              <div className="flex flex-wrap gap-2">
                {ALL_PERMISSIONS.map(perm => {
                  const active = roleForm.selectedPermissions.includes(perm)
                  return (
                    <button
                      key={perm}
                      type="button"
                      onClick={() => togglePermission(perm)}
                      className="text-[8px] font-mono px-2 py-1 rounded"
                      style={{
                        background: active ? '#5ba3ff22' : '#0a0f1a',
                        color: active ? '#5ba3ff' : '#6a8298',
                        border: `1px solid ${active ? '#5ba3ff44' : '#1a2030'}`,
                      }}
                    >
                      {perm}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setShowAddRole(false)} className="px-4 py-1.5 text-[10px] font-mono rounded" style={{ background: '#1a2030', color: '#6a8298' }}>Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-[10px] font-mono rounded font-bold" style={{ background: '#5ba3ff', color: '#000' }}>Create Role</button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-3">
          {roles.map((r) => (
            <div key={r.id} className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>{r.name}</div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#6a8298' }}>{r.description}</div>
                </div>
                <div className="flex gap-3 text-right">
                  <div>
                    <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Permissions</div>
                    <div className="text-[12px] font-mono font-bold" style={{ color: '#5ba3ff' }}>{r.permissions}</div>
                  </div>
                  <div>
                    <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Users</div>
                    <div className="text-[12px] font-mono font-bold" style={{ color: '#c8d8e8' }}>{r.users}</div>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 flex-wrap mt-2">
                {[
                  ...(r.name.includes('Admin') ? ['SYSTEM_CONFIG', 'USER_MANAGE', 'ROLE_MANAGE', 'AUDIT_VIEW'] : []),
                  ...(r.permissions >= 9 ? ['LOAN_APPROVE_L2', 'APPRAISAL_SUBMIT', 'SANCTION_GENERATE'] : []),
                  ...(r.permissions >= 5 ? ['LOAN_CREATE', 'CUSTOMER_KYC', 'DOC_UPLOAD'] : []),
                  'LOAN_VIEW', 'REPORT_VIEW',
                ].slice(0, r.permissions).map((p) => (
                  <span key={p} className="text-[8px] font-mono px-1.5 py-0.5 rounded" style={{ background: '#1a2030', color: '#6a8298', border: '1px solid #1a2030' }}>
                    {p}
                  </span>
                ))}
                {r.permissions > 6 && <span className="text-[8px] font-mono" style={{ color: '#3a5060' }}>+{r.permissions - 6} more</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      <div className="flex flex-col flex-1 min-w-0">
        <div className="px-6 py-3 flex items-center gap-3 flex-wrap" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="flex gap-2">
            {(['users', 'roles'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="px-3 py-1.5 text-[10px] font-mono rounded capitalize"
                style={{
                  background: tab === t ? '#5ba3ff22' : '#0e1520',
                  color: tab === t ? '#5ba3ff' : '#6a8298',
                  border: `1px solid ${tab === t ? '#5ba3ff44' : '#1a2030'}`,
                }}
              >
                {t === 'users' ? `Users (${users.length})` : `Roles (${roles.length})`}
              </button>
            ))}
          </div>
          <input
            className="flex-1 px-3 py-1.5 rounded text-[11px] font-mono outline-none"
            style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
            placeholder="Search users..."
          />
          <button onClick={() => { setShowAddUser(!showAddUser); setSelected(null) }} className="px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#5ba3ff', color: '#000', fontWeight: 600 }}>
            + Add User
          </button>
        </div>

        {showAddUser && (
          <form onSubmit={addUser} className="mx-6 my-4 rounded-lg p-5 space-y-4" style={{ background: '#0e1520', border: '1px solid #1c9be844' }}>
            <div className="text-[11px] font-semibold mb-1" style={{ color: '#c8d8e8' }}>Add New User</div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Full Name', key: 'name', type: 'text', placeholder: 'e.g. Anil Sharma' },
                { label: 'Email', key: 'email', type: 'email', placeholder: 'user@bank.com' },
                { label: 'Username', key: 'username', type: 'text', placeholder: 'auto-generated if blank' },
                { label: 'Password', key: 'password', type: 'password', placeholder: 'Temporary password' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>{f.label}</label>
                  <input
                    type={f.type}
                    required={f.key !== 'username'}
                    className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                    style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                    placeholder={f.placeholder}
                    value={(userForm as any)[f.key]}
                    onChange={e => setUserForm(p => ({ ...p, [f.key]: e.target.value }))}
                  />
                </div>
              ))}

              <div>
                <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Role</label>
                <select
                  className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                  style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                  value={userForm.role}
                  onChange={e => setUserForm(p => ({ ...p, role: e.target.value }))}
                >
                  {roles.map(r => <option key={r.id}>{r.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Branch</label>
                <select
                  className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                  style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                  value={userForm.branch}
                  onChange={e => setUserForm(p => ({ ...p, branch: e.target.value }))}
                >
                  {BRANCHES.map(b => <option key={b}>{b}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Status</label>
                <select
                  className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                  style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                  value={userForm.status}
                  onChange={e => setUserForm(p => ({ ...p, status: e.target.value }))}
                >
                  <option>Active</option><option>Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => setShowAddUser(false)} className="px-4 py-1.5 text-[10px] font-mono rounded" style={{ background: '#1a2030', color: '#6a8298' }}>Cancel</button>
              <button type="submit" className="px-4 py-1.5 text-[10px] font-mono rounded font-bold" style={{ background: '#5ba3ff', color: '#000' }}>Create User</button>
            </div>
          </form>
        )}

        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-[11px]">
            <thead className="sticky top-0" style={{ background: '#0a0f1a' }}>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {['User', 'Username', 'Role', 'Branch', 'Status', 'Last Login', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="cursor-pointer transition-all"
                  style={{ borderBottom: '1px solid #0e1520', background: selected === u.id ? '#1a2a3a' : 'transparent' }}
                  onClick={() => { setSelected(u.id === selected ? null : u.id); setShowAddUser(false) }}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-mono font-bold" style={{ background: '#1a3a6a', color: '#5ba3ff' }}>
                        {u.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div className="font-medium" style={{ color: '#c8d8e8' }}>{u.name}</div>
                        <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono" style={{ color: '#6a8298' }}>{u.username}</td>
                  <td className="px-4 py-3 text-[10px]" style={{ color: '#c8d8e8' }}>{u.role}</td>
                  <td className="px-4 py-3 text-[10px]" style={{ color: '#6a8298' }}>{u.branch}</td>
                  <td className="px-4 py-3">
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ color: STATUS_COLOR[u.status], background: STATUS_COLOR[u.status] + '18', border: `1px solid ${STATUS_COLOR[u.status]}30` }}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px]" style={{ color: '#3a5060' }}>{u.lastLogin}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button className="text-[9px] font-mono px-2 py-1 rounded" style={{ background: '#1a2030', color: '#c8d8e8' }}>Edit</button>
                      {u.status === 'Active'
                        ? <button className="text-[9px] font-mono px-2 py-1 rounded" style={{ background: '#f0455f18', color: '#f0455f' }}>Lock</button>
                        : <button className="text-[9px] font-mono px-2 py-1 rounded" style={{ background: '#22c55e18', color: '#22c55e' }}>Unlock</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {detail && !showAddUser && (
        <div style={{ width: 280, borderLeft: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
          <div className="px-5 py-4" style={{ borderBottom: '1px solid #1a2030' }}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-mono font-bold" style={{ background: '#1a3a6a', color: '#5ba3ff' }}>
                {detail.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <div className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>{detail.name}</div>
                <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{detail.username}</div>
              </div>
            </div>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded" style={{ color: STATUS_COLOR[detail.status], background: STATUS_COLOR[detail.status] + '18' }}>
              ● {detail.status}
            </span>
          </div>
          <div className="px-5 py-4 space-y-3">
            {[
              { label: 'Role', value: detail.role },
              { label: 'Branch', value: detail.branch },
              { label: 'Email', value: detail.email },
              { label: 'Last Login', value: detail.lastLogin },
            ].map(f => (
              <div key={f.label}>
                <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{f.label}</div>
                <div className="text-[10px] mt-0.5" style={{ color: '#c8d8e8' }}>{f.value}</div>
              </div>
            ))}
            <div className="pt-2 flex gap-2">
              <button className="flex-1 py-1.5 text-[9px] font-mono rounded" style={{ background: '#5ba3ff', color: '#000', fontWeight: 600 }}>Edit User</button>
              <button className="flex-1 py-1.5 text-[9px] font-mono rounded" style={{ background: '#f5a62218', color: '#f5a623', border: '1px solid #f5a62244' }}>Reset Password</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
