import React, { useEffect, useState } from 'react';
import { getDashboardStats } from '../../services/adminService';
import { useTranslation } from 'react-i18next';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const StatCard = ({ icon, label, value, color }) => (
  <div className={`bg-surface rounded-xl p-6 border ${color} flex items-center gap-5`}>
    <div className="text-4xl">{icon}</div>
    <div>
      <p className="text-textSecondary text-sm mb-1">{label}</p>
      <p className="text-3xl font-extrabold text-white">{value ?? '—'}</p>
    </div>
  </div>
);

const AdminDashboard = () => {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getDashboardStats()
      .then((r) => setStats(r.data.data))
      .catch(() => {});
  }, []);

  const userChartData = {
    labels: ['VIP Users', 'Normal Users'],
    datasets: [
      {
        data: stats ? [stats.totalVipUsers, stats.totalUsers - stats.totalVipUsers] : [0, 0],
        backgroundColor: ['#f59e0b', '#3b82f6'],
        borderColor: ['#b45309', '#1d4ed8'],
        borderWidth: 1,
      },
    ],
  };

  const chapterChartData = {
    labels: ['Public', 'Member', 'VIP'],
    datasets: [
      {
        data: stats ? [stats.publicChaptersCount, stats.memberChaptersCount, stats.vipChaptersCount] : [0, 0, 0],
        backgroundColor: ['#10b981', '#3b82f6', '#f59e0b'],
        borderColor: ['#047857', '#1d4ed8', '#b45309'],
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    plugins: {
      legend: {
        labels: {
          color: '#9ca3af',
        },
      },
    },
  };

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-white mb-8">{t('admin.dashboard.title')}</h1>
      
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <StatCard icon="📚" label={t('admin.dashboard.totalStories')} value={stats?.totalStories} color="border-blue-500/30" />
        <StatCard icon="📄" label={t('admin.dashboard.totalChapters')} value={stats?.totalChapters} color="border-orange-500/30" />
        <StatCard icon="👥" label={t('admin.dashboard.totalUsers')} value={stats?.totalUsers} color="border-green-500/30" />
        <StatCard icon="👑" label="Tổng số VIP" value={stats?.totalVipUsers} color="border-yellow-500/30" />
      </div>
      
      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
        <div className="bg-surface rounded-xl p-6 border border-gray-800 flex flex-col items-center">
          <h2 className="text-xl font-bold text-white mb-6">Tỷ lệ Người dùng VIP</h2>
          <div className="w-64 h-64">
            <Doughnut data={userChartData} options={chartOptions} />
          </div>
        </div>

        <div className="bg-surface rounded-xl p-6 border border-gray-800 flex flex-col items-center">
          <h2 className="text-xl font-bold text-white mb-6">Phân bổ Quyền truy cập Chương</h2>
          <div className="w-64 h-64">
            <Doughnut data={chapterChartData} options={chartOptions} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
