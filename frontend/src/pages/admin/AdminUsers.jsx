import { confirmDialog } from '../../utils/confirm';
import { toast } from '../../utils/toast';
import React, { useEffect, useState } from 'react';
import { adminGetUsers, adminSetVip } from '../../services/adminService';
import { useTranslation } from 'react-i18next';

const AdminUsers = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = () => {
    setLoading(true);
    adminGetUsers()
      .then((r) => setUsers(r.data.data?.content || r.data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, []);

  const toggleVip = async (user) => {
    const newVip = !user.isVip;
    const action = newVip ? t('admin.users.grantVipLabel') : t('admin.users.revokeVipLabel');
    if (!await confirmDialog(t('messages.CONFIRM_VIP', { action, username: user.username }))) return;
    try {
      await adminSetVip(user.id, newVip);
      fetchUsers();
    } catch (err) {
      toast.success(err.response?.data?.message || t('errors.UNKNOWN'));
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-white mb-6">{t('admin.users.title')}</h1>
      {loading ? (
        <div className="text-textSecondary">{t('admin.common.loading')}</div>
      ) : (
        <div className="bg-surface rounded-xl border border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800 text-textSecondary text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left p-4 w-12">#</th>
                <th className="text-left p-4">{t('admin.users.username')}</th>
                <th className="text-left p-4 hidden md:table-cell">{t('admin.users.email')}</th>
                <th className="text-left p-4">{t('admin.users.role')}</th>
                <th className="text-left p-4">{t('admin.users.vip')}</th>
                <th className="text-right p-4">{t('admin.common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="p-4 text-textSecondary">{i + 1}</td>
                  <td className="p-4 font-medium text-white">{u.username}</td>
                  <td className="p-4 text-textSecondary hidden md:table-cell">{u.email}</td>
                  <td className="p-4">
                    <span className={`text-xs font-bold px-2 py-1 rounded ${u.role === 'ADMIN' ? 'bg-red-500/20 text-red-400' : 'bg-gray-700 text-textSecondary'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">
                    {u.isVip ? (
                      <span className="text-xs font-bold px-2 py-1 rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/40">VIP ✓</span>
                    ) : (
                      <span className="text-xs text-textSecondary">—</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    {u.role !== 'ADMIN' && (
                      <button
                        onClick={() => toggleVip(u)}
                        className={`text-xs px-3 py-1.5 rounded transition-colors font-medium border ${
                          u.isVip
                            ? 'bg-gray-800/50 text-gray-400 border-gray-700 hover:bg-gray-700 hover:text-white'
                            : 'bg-yellow-600/20 text-yellow-500 border-yellow-600/30 hover:bg-yellow-600 hover:text-white'
                        }`}
                      >
                        {u.isVip ? t('admin.users.revokeVipBtn') : t('admin.users.grantVipBtn')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan="6" className="p-8 text-center text-textSecondary">{t('admin.users.notFound')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
