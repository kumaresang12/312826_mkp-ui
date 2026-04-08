# Authentication Flow Demo - Complete Walkthrough

## 🔐 Current Configuration

```javascript
SESSION_DURATION: 1 minute (60 seconds) - FOR TESTING
// Production: 1 hour (3600 seconds)

TOKEN_REFRESH_CHECK: Every 60 seconds
SESSION_VALIDITY_CHECK: Every 10 seconds
TOKEN_REFRESH_THRESHOLD: 70 seconds before expiry
SESSION_WARNING: When ≤ 30 seconds remaining

Keycloak Access Token Lifespan: ~5 minutes (300 seconds) - Server configured
Keycloak Refresh Token Lifespan: ~30 minutes (1800 seconds) - Server configured
```

---

## 🚀 Flow 1: Initial Login (Fresh Start)

### **User Action: Opens App**
```
https://fullstackdecdev.gvsmb.com/riai/marketplace-ui/#/ppl-reinv
```

### **Step-by-Step:**

```
┌─────────────────────────────────────────────────────────────┐
│ 1. App Loads                                                 │
├─────────────────────────────────────────────────────────────┤
│ → AuthProvider.js mounts                                     │
│ → Calls keycloak.init({ onLoad: "check-sso" })             │
│ → Checks if user has valid Keycloak session                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────┐
        │ Is there a valid Keycloak token?  │
        └───────────────────────────────────┘
                ↓                    ↓
            [NO]                  [YES]
                ↓                    ↓
                                Skip to Step 5
                ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. No Valid Token Found                                      │
├─────────────────────────────────────────────────────────────┤
│ → keycloak.authenticated = false                            │
│ → AuthProvider redirects to /ppl-reinv/login                │
│ → Shows loading spinner briefly                              │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. Login Page Auto-Redirect                                  │
├─────────────────────────────────────────────────────────────┤
│ → PPLLoginPage component mounts                             │
│ → useEffect calls keycloak.login()                          │
│ → Builds Keycloak URL with OAuth params                      │
│ → Browser redirects to:                                      │
│                                                               │
│   https://fullstackdecdev.gvsmb.com/auth/realms/           │
│   devopsplatform/protocol/openid-connect/auth?              │
│   client_id=marketplace-web-core&                            │
│   redirect_uri=.../#/ppl-reinv&                             │
│   response_type=code&                                        │
│   scope=openid&                                              │
│   code_challenge=... (PKCE)                                  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. Keycloak/ADO Login Page                                   │
├─────────────────────────────────────────────────────────────┤
│ 👤 USER SEES: Azure AD/Entra ID Login Page                  │
│                                                               │
│ User enters:                                                  │
│ - Email: user@domain.com                                     │
│ - Password: ********                                         │
│ - (Optional) MFA code                                        │
│                                                               │
│ 👤 USER CLICKS: "Sign In"                                    │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. Authentication Success                                     │
├─────────────────────────────────────────────────────────────┤
│ → Keycloak validates credentials with Azure AD               │
│ → Creates SSO session in Keycloak                           │
│ → Generates tokens:                                          │
│   • Access Token (JWT) - Valid for ~5 minutes               │
│   • Refresh Token - Valid for ~30 minutes                    │
│   • ID Token                                                 │
│                                                               │
│ → Redirects back to app:                                     │
│   https://.../#/ppl-reinv?state=...&code=...                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. App Receives Tokens                                       │
├─────────────────────────────────────────────────────────────┤
│ → keycloak.init() completes successfully                     │
│ → keycloak.authenticated = true                             │
│ → keycloak.token = "eyJhbGciOiJSUzI1NiIsInR5cCI..."        │
│ → keycloak.tokenParsed = {                                  │
│     exp: 1704110100,  // Expires in 300 seconds             │
│     iat: 1704109800,  // Issued now                         │
│     preferred_username: "john.doe@domain.com",               │
│     email: "john.doe@domain.com",                            │
│     realm_access: { roles: ["user", "admin"] }              │
│   }                                                          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 7. Session Initialization                                    │
├─────────────────────────────────────────────────────────────┤
│ → extractUserData() extracts:                               │
│   • username: "john.doe" (removed @domain.com)              │
│   • email: "john.doe@domain.com"                            │
│   • roles: ["user", "admin"]                                │
│                                                               │
│ → dispatch(setUser(userData)) → Redux store updated          │
│                                                               │
│ → startSession() called:                                     │
│   • sessionStorage.setItem("session_start_time", Date.now())│
│   • Console: "Session started - will expire in 1 minute"    │
│                                                               │
│ → setupTokenExpirationHandler() → Listens for token expiry  │
│ → setupTokenRefresh() → Starts 60s interval                 │
│ → setupSessionCheck() → Starts 10s interval                 │
│                                                               │
│ → cleanupOAuthParams() → Removes ?state=...&code=... from URL│
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 8. Dashboard Renders                                         │
├─────────────────────────────────────────────────────────────┤
│ 👤 USER SEES: Main Dashboard                                │
│                                                               │
│ - Welcome back, John!                                        │
│ - Agent Marketplace                                          │
│ - User avatar: "JD"                                          │
│ - Full app functionality available                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flow 2: Automatic Token Refresh (Background Process)

### **Timeline: Token is Valid for 5 Minutes (300 seconds)**

```
Time    Session    Access Token    Action                    Console Log
        Status     Remaining
─────────────────────────────────────────────────────────────────────────
0:00    ✅ Valid   300s (5:00)     User logs in              "Session started"
                                   Token issued              
                                                             
0:10    ✅ Valid   290s (4:50)     Session check runs        (No output)
                                   Token check runs          
                                                             
0:20    ✅ Valid   280s (4:40)     Session check runs        (No output)
                                   Token check runs          
                                                             
0:30    ⚠️ Warning 270s (4:30)     Session check runs        "Session will expire
        30s left                   Token check runs          in 30 seconds"
                                                             
0:40    ⚠️ Warning 260s (4:20)     Session check runs        "Session will expire
        20s left                   Token check runs          in 20 seconds"
                                                             
0:50    ⚠️ Warning 250s (4:10)     Session check runs        "Session will expire
        10s left                   Token check runs          in 10 seconds"
                                                             
1:00    ❌ EXPIRED 240s (4:00)     🚨 SESSION TIMEOUT!       "Session expired..."
        (60s)                      handleSessionExpiry()     → Redirect to login
                                   ❌ USER LOGGED OUT
```

### **If Session Was Still Valid (No 1-minute timeout):**

```
Time    Access Token    Action                              Console Log
        Remaining
────────────────────────────────────────────────────────────────────────
0:00    300s (5:00)    Token issued                         
                                                            
1:00    240s (4:00)    Check: 240s > 70s → Skip refresh    (Silent)
                                                            
2:00    180s (3:00)    Check: 180s > 70s → Skip refresh    (Silent)
                                                            
3:00    120s (2:00)    Check: 120s > 70s → Skip refresh    (Silent)
                                                            
4:00    60s  (1:00)    Check: 60s < 70s → 🔄 REFRESH!      "Token refreshed
                       keycloak.updateToken(70)             automatically"
                       New token issued (valid 5 min)       
                                                            
5:00    300s (5:00)    Check: 300s > 70s → Skip refresh    (Silent)
        (new token)                                         
```

---

## ⏱️ Flow 3: Session Expires (1 Minute Timeout)

### **User is actively using the app, but session reaches 1 minute:**

```
┌─────────────────────────────────────────────────────────────┐
│ Time: 1:00 (60 seconds elapsed)                              │
├─────────────────────────────────────────────────────────────┤
│ Session Check Interval Runs:                                │
│ → isSessionValid() returns false                            │
│ → handleSessionExpiry() triggered                           │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Cleanup Actions                                              │
├─────────────────────────────────────────────────────────────┤
│ → clearInterval(tokenRefreshInterval)                       │
│ → clearInterval(sessionCheckInterval)                       │
│ → clearSession() → sessionStorage.removeItem("session_...")│
│ → keycloak.clearToken() → Local token cleared              │
│ → dispatch(setUser(null)) → Redux cleared                   │
│                                                               │
│ 📝 Console: "Session expired (1 minute limit reached)"      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Redirect to Login                                            │
├─────────────────────────────────────────────────────────────┤
│ → window.location.replace("#/ppl-reinv/login?expired=true") │
│                                                               │
│ 👤 USER SEES: Brief blank screen (~100ms)                   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Auto-Redirect to Keycloak                                    │
├─────────────────────────────────────────────────────────────┤
│ → PPLLoginPage detects ?expired=true                        │
│ → Calls keycloak.login({ prompt: 'login' })                │
│ → Forces re-authentication (bypasses SSO)                   │
│                                                               │
│ 👤 USER SEES: Keycloak/AD Login Page                        │
│               Must enter credentials again                   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ User Re-Authenticates                                        │
├─────────────────────────────────────────────────────────────┤
│ 👤 USER ACTION: Enters credentials                          │
│ → Back to Flow 1, Step 5                                    │
│ → New session created                                        │
│ → Back to dashboard                                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚪 Flow 4: Manual Logout (User Clicks Logout Button)

```
┌─────────────────────────────────────────────────────────────┐
│ User Action: Clicks Logout Button                           │
├─────────────────────────────────────────────────────────────┤
│ 👤 USER: Clicks "Logout" in dropdown menu                   │
│ → handleLogout() function called                            │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Step 1: Clear Application State                             │
├─────────────────────────────────────────────────────────────┤
│ → dispatch(setUser(null))                                   │
│   • Redux state: { UserReducer: { username: null } }       │
│                                                               │
│ → await client.clearStore()                                 │
│   • Apollo GraphQL cache cleared                             │
│   • All cached queries removed                               │
│                                                               │
│ 📝 Console: "Logout initiated - clearing tokens..."         │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Step 2: Clear Browser Storage                               │
├─────────────────────────────────────────────────────────────┤
│ → localStorage.clear()                                       │
│   • Removes all localStorage items                           │
│                                                               │
│ → sessionStorage.clear()                                     │
│   • Removes session_start_time                               │
│   • Removes all session data                                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Step 3: Clear Keycloak Token (Local Only)                   │
├─────────────────────────────────────────────────────────────┤
│ → keycloak.clearToken()                                     │
│   • keycloak.token = null                                   │
│   • keycloak.refreshToken = null                            │
│   • keycloak.authenticated = false                          │
│                                                               │
│ ⚠️ NOTE: Keycloak SSO session NOT cleared yet              │
│          (Still valid on server)                             │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Step 4: Redirect with Expired Flag                          │
├─────────────────────────────────────────────────────────────┤
│ → window.location.replace("#/ppl-reinv/login?expired=true") │
│                                                               │
│ 👤 USER SEES: Brief blank screen (~50-100ms)                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Step 5: Auto-Redirect to Keycloak Login                     │
├─────────────────────────────────────────────────────────────┤
│ → PPLLoginPage mounts                                        │
│ → Detects ?expired=true parameter                           │
│ → Calls: keycloak.login({ prompt: 'login' })               │
│   • prompt: 'login' forces re-authentication                │
│   • Bypasses SSO auto-login                                  │
│                                                               │
│ 👤 USER SEES: Keycloak/AD Login Page                        │
│               (Must enter credentials)                       │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔍 Flow 5: API Request with Token

### **User performs an action that requires API call:**

```
┌─────────────────────────────────────────────────────────────┐
│ 1. User Action (e.g., Fetch Agents)                         │
├─────────────────────────────────────────────────────────────┤
│ 👤 USER: Views marketplace page                             │
│ → React component calls useQuery(fetchAgentQuery)           │
│ → Apollo Client prepares GraphQL request                     │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. Apollo SetContextLink (authLink)                         │
├─────────────────────────────────────────────────────────────┤
│ → Intercepts request before sending                         │
│ → Calls: const token = await getToken()                     │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. tokenService.js - getToken()                             │
├─────────────────────────────────────────────────────────────┤
│ Check 1: Is user authenticated?                             │
│ → if (!keycloak.authenticated) return null;                │
│                                                               │
│ Check 2: Is session valid?                                  │
│ → if (!isSessionValid()) {                                  │
│     console.error("Session expired in tokenService");        │
│     return null;                                             │
│   }                                                          │
│                                                               │
│ Check 3: Is token still valid?                              │
│ → await keycloak.updateToken(30)                            │
│   • If expires in < 30s, refresh it                         │
│   • Otherwise use existing token                             │
│                                                               │
│ → return keycloak.token;                                    │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. Add Authorization Header                                  │
├─────────────────────────────────────────────────────────────┤
│ → headers: {                                                │
│     ...existingHeaders,                                      │
│     Authorization: "Bearer eyJhbGciOiJSUzI1NiIsInR5..."    │
│   }                                                          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. Send Request to GraphQL API                              │
├─────────────────────────────────────────────────────────────┤
│ → POST https://api.../graphql/                              │
│ → Headers: { Authorization: "Bearer ..." }                  │
│ → Body: { query: "query fetchAgents { ... }" }             │
└─────────────────────────────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────┐
        │   API Response Status?             │
        └───────────────────────────────────┘
            ↓           ↓           ↓
         [200]       [401]      [GraphQL Error]
            ↓           ↓           ↓
         Success   Network 401   GraphQL 401
            ↓           ↓           ↓
         Data      Token Expired  Permission
         Returned  → Refresh      Denied
                   → Retry        → Show Error
```

### **Handling 401 Network Error (Token Expired):**

```
┌─────────────────────────────────────────────────────────────┐
│ errorLink (onError) Detects 401                             │
├─────────────────────────────────────────────────────────────┤
│ → isTokenExpirationError(error) = true                      │
│ → 📝 Console: "[Network 401] Token expired - will refresh"  │
│ → Call: retryRequestAfterRefresh()                          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Attempt Token Refresh                                        │
├─────────────────────────────────────────────────────────────┤
│ → handleAuthError() called                                  │
│ → await keycloak.updateToken(-1) // Force refresh           │
│                                                               │
│ If successful:                                               │
│ → 📝 Console: "Token refreshed successfully"                │
│ → Retry original request with new token                      │
│ → User sees no error                                         │
│                                                               │
│ If failed:                                                   │
│ → 📝 Console: "Token refresh failed"                        │
│ → Request fails                                              │
│ → User sees error (but stays logged in if session valid)    │
└─────────────────────────────────────────────────────────────┘
```

### **Handling GraphQL 401 Error (Permission Denied):**

```
┌─────────────────────────────────────────────────────────────┐
│ errorLink Detects GraphQL Error                             │
├─────────────────────────────────────────────────────────────┤
│ → CombinedGraphQLErrors.is(error) = true                    │
│ → extensions.code === 'UNAUTHENTICATED'                     │
│ → isTokenExpirationError(error) = false                     │
│ → 📝 Console: "[GraphQL 401] Permission/Authorization..."   │
│                                                               │
│ → DO NOT refresh token                                       │
│ → Pass error to component                                    │
│ → Component shows error message to user                      │
│                                                               │
│ 👤 USER SEES: "You don't have permission to access this"    │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Token & Session Lifespans Summary

```
Component                Duration         Managed By           Purpose
─────────────────────────────────────────────────────────────────────────────
Access Token            ~5 minutes        Keycloak Server      API authentication
Refresh Token           ~30 minutes       Keycloak Server      Refresh access token
SSO Session             ~30 min idle      Keycloak Server      Remember login
                        ~10 hours max                          across apps
                                                               
App Session (Custom)    1 minute          Our App Code         Force re-login
                        (TESTING)         (sessionManager.js)  for security
                        1 hour (PROD)                          
                                                               
Token Refresh Check     Every 60s         AuthProvider         Proactive refresh
Session Validity Check  Every 10s         AuthProvider         Detect timeout
```

---

## 🎯 Key Testing Scenarios

### **Scenario 1: Normal Usage (Within 1 minute)**
```
1. Login → Dashboard
2. Browse marketplace
3. View agent details
4. API calls work seamlessly
5. Tokens refresh automatically in background
6. Within 1 minute: No interruption
```

### **Scenario 2: Idle for 1 Minute**
```
1. Login → Dashboard
2. Leave browser tab open
3. Don't touch anything for 60 seconds
4. At 30s: Console warning "Session will expire in 30 seconds"
5. At 60s: Auto-redirect to login
6. Must re-enter credentials
```

### **Scenario 3: Active Use Beyond 1 Minute**
```
1. Login → Dashboard
2. Actively clicking, viewing agents
3. At 30s: Warning "Session will expire..."
4. At 60s: Still logged out (session timeout enforced)
5. Redirect to login even if actively using
```

### **Scenario 4: Manual Logout**
```
1. Login → Dashboard
2. Click user avatar → Logout
3. Instant redirect to Keycloak login
4. No prompts, no confirmations
5. Clean logout experience
```

### **Scenario 5: Token Expires (No Session Timeout)**
```
If session was 1 hour instead of 1 minute:

1. Login → Dashboard
2. Access token expires after 5 minutes
3. Background refresh happens automatically
4. User doesn't notice anything
5. Continues working seamlessly
```

---

## 🔧 Console Commands for Testing

Open browser DevTools console and try these:

```javascript
// Check current authentication status
keycloak.authenticated

// Check token expiration
const exp = keycloak.tokenParsed.exp * 1000;
const remaining = Math.floor((exp - Date.now()) / 1000);
console.log(`Token valid for ${remaining} seconds`);

// Check session expiration
const sessionStart = parseInt(sessionStorage.getItem('session_start_time'));
const sessionElapsed = Math.floor((Date.now() - sessionStart) / 1000);
const sessionRemaining = 60 - sessionElapsed; // 60s session
console.log(`Session: ${sessionElapsed}s elapsed, ${sessionRemaining}s remaining`);

// Force token refresh
keycloak.updateToken(-1).then(() => console.log('Token refreshed!'));

// View full token payload
console.log(keycloak.tokenParsed);

// View user data from Redux
// (Open Redux DevTools and check UserReducer state)
```

---

## 📝 Summary

| Action | Triggers | Result |
|--------|----------|--------|
| **Open App** | keycloak.init() | Check SSO → Login or Dashboard |
| **Login** | User credentials | New tokens + session → Dashboard |
| **Use App** | API calls | Auto-token refresh if needed |
| **Wait 30s** | Session check | Console warning |
| **Wait 60s** | Session check | Auto-logout → Login page |
| **Click Logout** | handleLogout() | Clear everything → Login page |
| **Token Expires** | keycloak.onTokenExpired | Auto-refresh (if session valid) |
| **API 401** | errorLink | Refresh token → Retry request |
| **GraphQL 401** | errorLink | Show error (no refresh) |

---

## 🎬 Visual Timeline (Full 1-Minute Session)

```
0s    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 100%
      🚀 Login → Dashboard
      ✅ Session starts
      ✅ Token valid for 300s
      
10s   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 83%
      ✅ Checks run (silent)
      
20s   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 67%
      ✅ Checks run (silent)
      
30s   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 50%
      ⚠️ Warning: "30 seconds remaining"
      
40s   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 33%
      ⚠️ Warning: "20 seconds remaining"
      
50s   ━━━━━━━━━━━━━━━━━━━━━━━ 17%
      ⚠️ Warning: "10 seconds remaining"
      
60s   ━━━━━━━━━━━━━━━━━━━ 0%
      🚨 SESSION EXPIRED!
      → Clear tokens
      → Redirect to login
      → User must re-authenticate
```

---

**End of Demo Document**
