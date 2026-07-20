import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import keycloak from '../helpers/auth/keycloak';
import brandConfig from "../../config.json";
 
const LoginPage = () => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
 
  useEffect(() => {
    document.documentElement.classList.add('login-no-scroll');
    document.body.classList.add('login-no-scroll');
 
    setIsLoading(false);
 
    return () => {
      document.documentElement.classList.remove('login-no-scroll');
      document.body.classList.remove('login-no-scroll');
    };
  }, []);
 
  const handleLogin = () => {
    if (keycloak?.login) {
      return keycloak.login({
        redirectUri: `${window.location.origin}${window.location.pathname}${window.location.search}#/dashboard`,
        idpHint: process.env.KEYCLOAK_IP_ALIAS,
      });
    }
 
    window.location.reload();
  };
 
  if (isLoading) {
    return (
      <div className="login-loading">
        <div className="mpDeployLoading__spinner" />
        <p className="login-loading-text">Loading...</p>
      </div>
    );
  }
 
  return (
    <div className="login-page">
      <div className="login-logo">
        <div className="login-brand">
          <h1 className="login-brand-title">
            {brandConfig.brand_name || "Application"}
          </h1>
        </div>
      </div>
 
      <div className="login-content">
        <div className="login-content-wrapper">
          <div className="login-hero">
            <h1 className="login-hero-title">{t('auth.loginRequired')}</h1>
            <p className="login-hero-description">Please login to continue</p>
          </div>

          <div className="login-form-section">
            <button
              onClick={handleLogin}
              className="login-button"
            >
              {t('common.login')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;