import { toast } from '../utils/toast';
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useTranslation } from 'react-i18next';

const TransactionHistoryPage = () => {
  const { t } = useTranslation();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const fetchTransactions = async (pageNumber = 0) => {
    try {
      setLoading(true);
      const res = await api.get(`/transactions/my-history?page=${pageNumber}&size=10`);
      if (res.data.success === true) {
        setTransactions(res.data.data.content);
        setTotalPages(res.data.data.totalPages);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error(t('transactions.fetchError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(page);
  }, [page]);

  const handlePrevPage = () => {
    if (page > 0) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (page < totalPages - 1) setPage(page + 1);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('vi-VN');
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SUCCESS':
        return <span className="px-2 py-1 bg-green-500/20 text-green-500 rounded text-xs font-bold border border-green-500/50">{t('transactions.statusSuccess')}</span>;
      case 'PENDING':
        return <span className="px-2 py-1 bg-yellow-500/20 text-yellow-500 rounded text-xs font-bold border border-yellow-500/50">{t('transactions.statusPending')}</span>;
      case 'FAILED':
      case 'CANCELLED':
        return <span className="px-2 py-1 bg-red-500/20 text-red-500 rounded text-xs font-bold border border-red-500/50">{t('transactions.statusFailedCancelled')}</span>;
      default:
        return <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded text-xs font-bold border border-gray-500/50">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-extrabold text-white mb-8">{t('transactions.title')}</h1>

        <div className="bg-surface rounded-xl border border-gray-800 shadow-xl overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-textSecondary">{t('transactions.loading')}</div>
          ) : transactions.length === 0 ? (
            <div className="p-8 text-center text-textSecondary">
              {t('transactions.empty')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-800">
                <thead className="bg-gray-800/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">{t('transactions.orderCode')}</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">{t('transactions.package')}</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">{t('transactions.amount')}</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">{t('transactions.status')}</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">{t('transactions.createdAt')}</th>
                  </tr>
                </thead>
                <tbody className="bg-surface divide-y divide-gray-800">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-gray-800/30 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-textPrimary">#{tx.orderCode}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">{tx.packageName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-primary">{formatCurrency(tx.amount)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{getStatusBadge(tx.status)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-textSecondary">{formatDate(tx.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="bg-gray-800/30 px-6 py-4 flex items-center justify-between border-t border-gray-800">
              <button
                onClick={handlePrevPage}
                disabled={page === 0}
                className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                  page === 0
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    : 'bg-primary/20 text-primary hover:bg-primary/40 border border-primary/50'
                }`}
              >
                {t('transactions.prev')}
              </button>
              <span className="text-sm text-textSecondary">
                {t('transactions.pageLabel')} <span className="font-medium text-white">{page + 1}</span> / <span className="font-medium text-white">{totalPages}</span>
              </span>
              <button
                onClick={handleNextPage}
                disabled={page >= totalPages - 1}
                className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                  page >= totalPages - 1
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    : 'bg-primary/20 text-primary hover:bg-primary/40 border border-primary/50'
                }`}
              >
                {t('transactions.next')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransactionHistoryPage;
