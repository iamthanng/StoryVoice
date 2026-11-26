import React, { useEffect, useState, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const DepositPage = () => {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    api.get('/packages')
      .then((res) => {
        setPackages(res.data.data || []);
      })
      .catch((err) => {
        console.error('Error fetching packages:', err);
        setError(t('deposit.fetchError'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user, navigate, t]);

  const handleBuyPackage = async (pkgId) => {
    setProcessingId(pkgId);
    setError('');
    try {
      const returnUrl = window.location.origin + '/deposit?status=success';
      const cancelUrl = window.location.origin + '/deposit?status=cancel';
      
      const res = await api.post('/transactions/create-payment-link', {
        packageId: pkgId,
        returnUrl,
        cancelUrl
      });
      
      if (res.data && res.data.data) {
        // Redirect to PayOS checkout URL
        window.location.href = res.data.data;
      }
    } catch (err) {
      console.error('Error creating payment link:', err);
      setError(t('deposit.createPaymentError'));
      setProcessingId(null);
    }
  };

  const vipPackages = packages.filter(p => p.type === 'VIP');
  const coinPackages = packages.filter(p => p.type === 'COIN');

  const urlParams = new URLSearchParams(window.location.search);
  const paymentStatus = urlParams.get('status');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold text-white mb-4">{t('deposit.title')}</h1>
        <p className="text-textSecondary text-lg max-w-2xl mx-auto">
          {t('deposit.subtitle')}
        </p>
      </div>

      {paymentStatus === 'success' && (
        <div className="mb-8 p-4 bg-green-500/10 border border-green-500/30 rounded-xl text-center">
          <h3 className="text-green-400 font-bold text-xl mb-1">{t('deposit.paymentSuccessTitle')}</h3>
          <p className="text-green-300/80">{t('deposit.paymentSuccessDesc')}</p>
        </div>
      )}

      {paymentStatus === 'cancel' && (
        <div className="mb-8 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-center">
          <h3 className="text-red-400 font-bold text-xl mb-1">{t('deposit.paymentCancelTitle')}</h3>
          <p className="text-red-300/80">{t('deposit.paymentCancelDesc')}</p>
        </div>
      )}

      {error && (
        <div className="mb-8 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-center text-red-400 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="space-y-16">
          
          {/* VIP Packages Section */}
          <section>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center border border-yellow-500/50 text-yellow-400 font-bold text-xl">
                👑
              </div>
              <h2 className="text-2xl font-bold text-white">{t('deposit.vipSectionTitle')}</h2>
            </div>
            
            {vipPackages.length === 0 ? (
              <p className="text-textSecondary italic">{t('deposit.noVipPackages')}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {vipPackages.map(pkg => (
                  <div key={pkg.id} className="bg-surface rounded-2xl border border-gray-800 p-6 flex flex-col hover:border-yellow-500/50 transition-colors relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
                    <h3 className="text-xl font-bold text-white mb-2">{pkg.name}</h3>
                    <p className="text-textSecondary text-sm mb-6 flex-1">{pkg.description}</p>
                    
                    <div className="mb-6">
                      <span className="text-3xl font-extrabold text-white">{pkg.priceVnd.toLocaleString('vi-VN')}</span>
                      <span className="text-textSecondary"> {t('deposit.currencyVnd')}</span>
                      <p className="text-yellow-400 font-medium text-sm mt-1">{t('deposit.durationDays', { days: pkg.durationDays })}</p>
                    </div>
                    
                    <button 
                      onClick={() => handleBuyPackage(pkg.id)}
                      disabled={processingId === pkg.id}
                      className="w-full py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {processingId === pkg.id ? t('common.processing') : t('deposit.upgradeNow')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Coin Packages Section */}
          <section>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center border border-orange-500/50 text-orange-400 font-bold text-xl">
                🪙
              </div>
              <h2 className="text-2xl font-bold text-white">{t('deposit.coinSectionTitle')}</h2>
            </div>
            
            {coinPackages.length === 0 ? (
              <p className="text-textSecondary italic">{t('deposit.noCoinPackages')}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {coinPackages.map(pkg => (
                  <div key={pkg.id} className="bg-surface rounded-2xl border border-gray-800 p-5 flex flex-col hover:border-primary/50 transition-colors items-center text-center">
                    <div className="text-4xl mb-3">💰</div>
                    <h3 className="text-lg font-bold text-white mb-1">{pkg.name}</h3>
                    <p className="text-primary font-extrabold text-xl mb-4">+{pkg.coinAmount} {t('deposit.coinUnit')}</p>
                    
                    <div className="mt-auto w-full">
                      <div className="text-textSecondary text-sm mb-3">{t('deposit.priceLabel')} <span className="text-white font-bold">{pkg.priceVnd.toLocaleString('vi-VN')} {t('deposit.currencyShort')}</span></div>
                      <button 
                        onClick={() => handleBuyPackage(pkg.id)}
                        disabled={processingId === pkg.id}
                        className="w-full py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-medium border border-gray-700 transition-colors disabled:opacity-50"
                      >
                        {processingId === pkg.id ? t('common.processing') : t('deposit.buyCoin')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

        </div>
      )}
    </div>
  );
};

export default DepositPage;
