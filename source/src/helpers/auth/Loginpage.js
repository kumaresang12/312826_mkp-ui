import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import keycloak from './keycloak';
import '../../styles/LoginPage.css';

const LoginPage = () => {
  const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        keycloak.init({
            onLoad: "check-sso",
            checkLoginIframe: false,
            pkceMethod: "S256",
        }).catch(() => { });
    }, []);

  //useEffect(() => {
  //  // Add no-scroll classes for login page
  //  document.documentElement.classList.add('login-no-scroll');
  //  document.body.classList.add('login-no-scroll');

  //  // Check if already authenticated
  //  if (keycloak.authenticated) {
  //    setIsAuthenticated(true);
  //    setIsLoading(false);
  //  } else {
  //    setIsLoading(false);
  //  }

  //  return () => {
  //    document.documentElement.classList.remove('login-no-scroll');
  //    document.body.classList.remove('login-no-scroll');
  //  };
    //}, []);

    useEffect(() => {
        document.documentElement.classList.add('login-no-scroll');
        document.body.classList.add('login-no-scroll');

        let cancelled = false;

        const checkAuth = async () => {
            try {
                const urlParams = new URLSearchParams(window.location.hash.split('?')[1]);
                const isExpired = urlParams.get('expired') === 'true';

                // 👉 If already authenticated (AuthProvider already did init)
                if (keycloak.authenticated) {
                    console.log("Already authenticated → redirecting");
                    if (!cancelled) setIsAuthenticated(true);
                    return;
                }

                // 👉 If session expired → force login immediately
                if (isExpired) {
                    console.log("Session expired → forcing login");

                    keycloak.login({
                        redirectUri: `${window.location.origin}${window.location.pathname}${window.location.search}#/ppl-reinv`,
                        prompt: 'login',
                        idpHint: 'oidc' //use IdP alias
                    });

                    return;
                }

            } catch (err) {
                console.error("Login check failed:", err);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        checkAuth();

        return () => {
            cancelled = true;
            document.documentElement.classList.remove('login-no-scroll');
            document.body.classList.remove('login-no-scroll');
        };
    }, []);
  //const handleLogin = () => {
  //  console.log('Initiating Keycloak login...');
  //  keycloak.login({
  //    redirectUri: `${window.location.origin}${window.location.pathname}${window.location.search}#/ppl-reinv`,
  //  });
    //};

    const handleLogin = () => {
        console.log('Initiating Keycloak login...');

        keycloak.login({
            redirectUri: `${window.location.origin}${window.location.pathname}${window.location.search}#/ppl-reinv`,
            idpHint: 'oidc'
        });
    };

  if (isLoading) {
    return (
      <div className="login-loading">
        <div className="mpDeployLoading__spinner" />
        <p className="login-loading-text">Loading...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/ppl-reinv" replace />;
  }

  return (
    <div className="login-page">
      {/* Logo */}
      <div className="login-logo">
        <div className="login-brand">
          <h1 className="login-brand-title">RIAI Marketplace</h1>
        </div>
      </div>

      {/* Main Content */}
      <div className="login-content">
        <div className="login-content-wrapper">

          {/* Left Side - Hero */}
          <div className="login-hero">
            <div className="login-badge">
              <span className="login-badge-pulse" />
              AI-DRIVEN
            </div>

            <h1 className="login-hero-title">AI Marketplace</h1>
            <p className="login-hero-subtitle">Accelerate Innovation with AI Agents</p>

            <div className="login-features">
              <div className="login-feature-item">
                <svg className="login-feature-icon" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Enterprise-grade AI agents</span>
              </div>
              <div className="login-feature-item">
                <svg className="login-feature-icon" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Secure SSO authentication</span>
              </div>
              <div className="login-feature-item">
                <svg className="login-feature-icon" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Role-based access control</span>
              </div>
            </div>
          </div>

          {/* Right Side - Login Card */}
          <div className="login-card-wrapper">
            <div className="login-sso-card">
              {/* Glow Effect */}
              <div className="login-card-glow" />

              {/* Card Border */}
              <div className="login-card-border">
                {/* Card Inner */}
                <div className="login-card-inner">
                  <div className="login-card-content">
                    {/* Icon */}
                    <div className="login-icon">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>

                    <h2 className="login-card-title">Welcome Back</h2>
                    <p className="login-card-subtitle">Sign in with your Accenture credentials</p>

                    {/* SSO Login Button */}
                    <button
                      type="button"
                      onClick={handleLogin}
                      className="login-sso-btn"
                    >
                      <span className="login-btn-content">
                        <svg className="login-btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                        Login with SSO
                      </span>
                    </button>

                    {/* Help Text */}
                    {/*<p className="login-help-text">*/}
                    {/*  Having trouble signing in?{' '}*/}
                    {/*  <a */}
                    {/*    href="#" */}
                    {/*    className="login-help-link"*/}
                    {/*    onClick={(e) => {*/}
                    {/*      e.preventDefault();*/}
                    {/*      console.log('Contact IT Support');*/}
                    {/*    }}*/}
                    {/*  >*/}
                    {/*    Contact IT Support*/}
                    {/*  </a>*/}
                    {/*</p>*/}

                    {/* Security Badge */}
                    <div className="login-security-badge">
                      <svg className="login-security-icon" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span>Secured by Keycloak SSO</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="login-footer">
        © 2026 Accenture. All rights reserved.
      </div>
    </div>
  );
};

export default LoginPage;
