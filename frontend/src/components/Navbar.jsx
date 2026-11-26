import React, { useContext, useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { t } = useTranslation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setIsDropdownOpen(false);
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 w-full backdrop-blur-md bg-surface/80 border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex-shrink-0">
            <Link to="/" className="text-2xl font-bold text-primary">
              StoryVoice
            </Link>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              <Link to="/" className="text-textPrimary hover:text-primary px-3 py-2 rounded-md font-medium transition-colors">
                {t('navbar.home')}
              </Link>
              <Link to="/browse" className="text-textPrimary hover:text-primary px-3 py-2 rounded-md font-medium transition-colors">
                {t('navbar.library')}
              </Link>
              {user && (
                <Link to="/favorites" className="text-textPrimary hover:text-primary px-3 py-2 rounded-md font-medium transition-colors">
                  Tủ Truyện
                </Link>
              )}
              {(user?.role === 'ROLE_ADMIN' || user?.role === 'ADMIN') && (
                <Link to="/admin" className="text-textPrimary hover:text-primary px-3 py-2 rounded-md font-medium transition-colors">
                  {t('navbar.admin')}
                </Link>
              )}
            </div>
          </div>
          <div className="hidden md:block">
            <div className="ml-4 flex items-center md:ml-6">
              {user ? (
                <div className="flex items-center space-x-4">

                  <div className="flex items-center space-x-1 bg-gray-800/50 px-3 py-1 rounded-full border border-gray-700">
                    <span className="text-yellow-400 font-bold">🪙</span>
                    <span className="text-white text-sm font-semibold">{user?.coinBalance || 0}</span>
                  </div>
                  <Link
                    to="/deposit"
                    className="bg-primary/20 hover:bg-primary/40 text-primary border border-primary/50 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                  >
                    Nạp Tiền
                  </Link>
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="flex items-center space-x-2 focus:outline-none"
                    >
                      <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center border border-gray-600 hover:border-primary transition-colors">
                        <span className="text-white font-bold">{user.username.charAt(0).toUpperCase()}</span>
                      </div>
                      <span className="text-white font-semibold truncate max-w-[120px]">{user.username}</span>
                      {(user?.isVip || (user?.vipExpiration && new Date(user.vipExpiration) > new Date())) && (
                        <span className="px-2 py-1 text-[10px] font-bold bg-yellow-500/20 text-yellow-500 rounded border border-yellow-500/50" title={user?.vipExpiration ? `Hết hạn: ${new Date(user.vipExpiration).toLocaleDateString()}` : 'VIP Vĩnh viễn'}>
                          VIP
                        </span>
                      )}
                      <svg className={`w-4 h-4 text-gray-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    
                    {isDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-surface border border-gray-800 rounded-md shadow-lg py-1 z-50">
                        <div className="px-4 py-2 border-b border-gray-800">
                          <p className="text-sm text-textSecondary">Đăng nhập với tên</p>
                          <p className="text-sm font-bold text-white truncate">{user.username}</p>
                        </div>
                        <Link
                          to="/transactions"
                          onClick={() => setIsDropdownOpen(false)}
                          className="block px-4 py-2 text-sm text-textPrimary hover:bg-gray-800 hover:text-primary transition-colors"
                        >
                          Lịch sử giao dịch
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
                        >
                          {t('navbar.logout')}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-x-2">
                  <Link
                    to="/login"
                    className="text-textPrimary hover:text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                  >
                    {t('navbar.login')}
                  </Link>
                  <Link
                    to="/register"
                    className="bg-primary hover:bg-orange-600 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                  >
                    {t('navbar.register')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
