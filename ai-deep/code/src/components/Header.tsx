import React, { useState } from 'react';
import Button from './Button';

export interface HeaderProps {
  logo?: React.ReactNode;
  logoText?: string;
  navigationItems?: Array<{
    label: string;
    href: string;
    isActive?: boolean;
  }>;
  userActions?: {
    isLoggedIn?: boolean;
    userName?: string;
    onLogin?: () => void;
    onSignUp?: () => void;
    onLogout?: () => void;
  };
  className?: string;
}

const Header: React.FC<HeaderProps> = ({
  logo,
  logoText = 'AI Deep',
  navigationItems = [
    { label: '首页', href: '#', isActive: true },
    { label: '产品', href: '#' },
    { label: '解决方案', href: '#' },
    { label: '定价', href: '#' },
    { label: '文档', href: '#' },
  ],
  userActions,
  className = '',
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const defaultLogo = (
    <div className="flex items-center space-x-2">
      <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
        <span className="text-white font-bold text-lg">AI</span>
      </div>
      <span className="text-xl font-bold text-gray-900">{logoText}</span>
    </div>
  );

  return (
    <header className={`sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200 ${className}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <a href="#" className="flex items-center">
              {logo || defaultLogo}
            </a>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navigationItems.map((item, index) => (
              <a
                key={index}
                href={item.href}
                className={`px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                  item.isActive
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-700 hover:text-blue-600'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* User Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {userActions?.isLoggedIn ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-700">
                  欢迎, {userActions.userName || '用户'}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={userActions.onLogout}
                >
                  退出
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={userActions?.onLogin}
                >
                  登录
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={userActions?.onSignUp}
                >
                  免费试用
                </Button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              type="button"
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-blue-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              <span className="sr-only">打开主菜单</span>
              {!isMobileMenuOpen ? (
                <svg
                  className="block h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              ) : (
                <svg
                  className="block h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200">
          <div className="px-2 pt-2 pb-3 space-y-1">
            {navigationItems.map((item, index) => (
              <a
                key={index}
                href={item.href}
                className={`block px-3 py-2 rounded-md text-base font-medium ${
                  item.isActive
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="pt-4 pb-3 border-t border-gray-200">
            {userActions?.isLoggedIn ? (
              <div className="px-5 space-y-3">
                <div className="text-sm font-medium text-gray-700">
                  欢迎, {userActions.userName || '用户'}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    userActions.onLogout?.();
                    setIsMobileMenuOpen(false);
                  }}
                >
                  退出
                </Button>
              </div>
            ) : (
              <div className="px-5 space-y-3">
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    userActions?.onLogin?.();
                    setIsMobileMenuOpen(false);
                  }}
                >
                  登录
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    userActions?.onSignUp?.();
                    setIsMobileMenuOpen(false);
                  }}
                >
                  免费试用
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;