import { confirmDialog } from '../../utils/confirm';
import { toast } from '../../utils/toast';
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';

const AdminSubscriptionPackagePage = () => {
  const { t } = useTranslation();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'VIP',
    durationDays: 30,
    coinAmount: 0,
    price: 0,
    isActive: true,
  });

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/packages');
      if (res.data.success === true) {
        setPackages(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching packages:', error);
      toast.error(t('admin.packages.fetchError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const handleOpenModal = (pkg = null) => {
    if (pkg) {
      setEditingPackage(pkg);
      setFormData({
        name: pkg.name,
        description: pkg.description || '',
        type: pkg.type,
        durationDays: pkg.durationDays || 0,
        coinAmount: pkg.coinAmount || 0,
        price: pkg.priceVnd,
        isActive: pkg.isActive,
      });
    } else {
      setEditingPackage(null);
      setFormData({
        name: '',
        description: '',
        type: 'VIP',
        durationDays: 30,
        coinAmount: 0,
        price: 0,
        isActive: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPackage(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        durationDays: formData.type === 'VIP' ? parseInt(formData.durationDays) : null,
        coinAmount: formData.type === 'COIN' ? parseInt(formData.coinAmount) : null,
        price: parseInt(formData.price),
      };

      if (editingPackage) {
        await api.put(`/admin/packages/${editingPackage.id}`, payload);
        toast.success(t('admin.packages.updateSuccess'));
      } else {
        await api.post('/admin/packages', payload);
        toast.success(t('admin.packages.createSuccess'));
      }
      handleCloseModal();
      fetchPackages();
    } catch (error) {
      console.error('Error saving package:', error);
      toast.error(t('admin.packages.saveError'));
    }
  };

  const handleDelete = async (id) => {
    if (await confirmDialog(t('admin.packages.deleteConfirm'))) {
      try {
        await api.delete(`/admin/packages/${id}`);
        toast.success(t('admin.packages.deleteSuccess'));
        fetchPackages();
      } catch (error) {
        console.error('Error deleting package:', error);
        toast.error(t('admin.packages.deleteError'));
      }
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">{t('admin.packages.title')}</h1>
        <button
          onClick={() => handleOpenModal()}
          className="bg-primary hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-lg shadow-primary/20"
        >
          <span>➕</span> {t('admin.packages.addNew')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full p-8 text-center text-textSecondary">{t('admin.packages.loading')}</div>
        ) : packages.length === 0 ? (
          <div className="col-span-full p-8 text-center text-textSecondary">{t('admin.packages.empty')}</div>
        ) : (
          packages.map((pkg) => (
            <div key={pkg.id} className={`bg-surface border ${pkg.isActive ? 'border-primary/30' : 'border-gray-700 opacity-70'} rounded-xl p-6 relative group overflow-hidden`}>
              <div className="absolute top-4 right-4 flex space-x-2">
                <button
                  onClick={() => handleOpenModal(pkg)}
                  className="p-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 rounded transition-colors"
                  title={t('admin.common.edit')}
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDelete(pkg.id)}
                  className="p-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded transition-colors"
                  title={t('admin.common.delete')}
                >
                  🗑️
                </button>
              </div>

              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">{pkg.type === 'VIP' ? '👑' : '🪙'}</span>
                <div>
                  <h3 className="text-xl font-bold text-white">{pkg.name}</h3>
                  <p className="text-sm text-textSecondary">{pkg.type === 'VIP' ? t('admin.packages.typeVip') : t('admin.packages.typeCoin')}</p>
                </div>
              </div>

              <div className="mb-4 h-12">
                <p className="text-sm text-gray-300 line-clamp-2">{pkg.description}</p>
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-textSecondary">{t('admin.packages.benefitsLabel')}</span>
                  <span className="font-bold text-white">
                    {pkg.type === 'VIP' ? t('admin.packages.vipDays', { days: pkg.durationDays }) : t('admin.packages.coinAmount', { amount: pkg.coinAmount })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-textSecondary">{t('admin.packages.statusLabel')}</span>
                  {pkg.isActive ? (
                    <span className="text-green-400 font-medium">{t('admin.packages.active')}</span>
                  ) : (
                    <span className="text-red-400 font-medium">{t('admin.packages.inactive')}</span>
                  )}
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-gray-800 flex justify-between items-end">
                <div>
                  <p className="text-xs text-textSecondary mb-1">{t('admin.packages.priceLabel')}</p>
                  <p className="text-2xl font-black text-primary">{formatCurrency(pkg.priceVnd)}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface w-full max-w-md rounded-xl border border-gray-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">
                {editingPackage ? t('admin.packages.modalEditTitle') : t('admin.packages.modalCreateTitle')}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-textSecondary mb-1">{t('admin.packages.form.name')}</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary transition-colors"
                  placeholder={t('admin.packages.form.namePlaceholder')}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-textSecondary mb-1">{t('admin.packages.form.description')}</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="2"
                  className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary transition-colors"
                  placeholder={t('admin.packages.form.descriptionPlaceholder')}
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-1">{t('admin.packages.form.type')}</label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary transition-colors"
                  >
                    <option value="VIP">{t('admin.packages.typeVip')}</option>
                    <option value="COIN">{t('admin.packages.typeCoin')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-1">{t('admin.packages.form.price')}</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    required
                    min="0"
                    className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>

              {formData.type === 'VIP' ? (
                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-1">{t('admin.packages.form.durationDays')}</label>
                  <input
                    type="number"
                    name="durationDays"
                    value={formData.durationDays}
                    onChange={handleChange}
                    required
                    min="1"
                    className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-1">{t('admin.packages.form.coinAmount')}</label>
                  <input
                    type="number"
                    name="coinAmount"
                    value={formData.coinAmount}
                    onChange={handleChange}
                    required
                    min="1"
                    className="w-full bg-background border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              )}

              <div className="flex items-center pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-primary focus:ring-primary focus:ring-offset-gray-800"
                />
                <label htmlFor="isActive" className="ml-2 text-sm font-medium text-white">
                  {t('admin.packages.form.isActive')}
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  {t('admin.common.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  {editingPackage ? t('admin.packages.form.saveChanges') : t('admin.packages.form.createSubmit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSubscriptionPackagePage;
