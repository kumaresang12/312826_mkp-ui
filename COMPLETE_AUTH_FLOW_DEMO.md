# Complete Authentication Flow - Demo Guide

## 🎯 Overview
This demo showcases the complete authentication system with Keycloak SSO, session management, token refresh, and role-based access control.

**Key Features:**
- ✅ Keycloak SSO Integration with PKCE
- ✅ 1-minute session timeout (testing mode)
- ✅ Automatic token refresh every 60 seconds
- ✅ Role-based persona access (Employee, Engineering, Org Admin, Consumer)
- ✅ Silent logout with session expiry
- ✅ Username extraction (removes @domain)

---

## 🚀 Demo Script

### **PART 1: Initial Login Flow** (30 seconds)

#### Step 1: Open Application
1. Navigate to: `https://fullstackdecdev.gvsmb.com/riai/marketplace-ui`
2. **Expected:** App loads with "Loading authentication..." spinner

#### Step 2: Automatic Redirect to Keycloak
1. **Expected:** Automatic redirect to Keycloak login page
2. **Console logs to watch:**
   ```
   Initializing Keycloak...
   Current URL: https://fullstackdecdev.gvsmb.com/riai/marketplace-ui
   Keycloak init completed. Authenticated: false
   User not authenticated - will redirect to login
   User not authenticated, redirecting to login
   ```

#### Step 3: Login with Credentials
1. Enter your Microsoft/Azure AD credentials
2. Click "Sign in"
3. **Expected:** Redirect back to app with authentication complete

#### Step 4: Post-Login
1. **Expected:** Dashboard loads with personalized welcome message
   - "Welcome back, [FirstName]"
   - User initials in avatar (top right)
   - Persona dropdown available

2. **Console logs to watch:**
   ```
   Keycloak init completed. Authenticated: true
   User authenticated successfully
   Token parsed: {email: "...", preferred_username: "...", realm_access: {...}}
   Extracted user data: {username: "firstname.lastname", email: "...", roles: [...]}
   Session started - will expire in 1 minutes
   ```

3. **Redux State:**
   - Open Redux DevTools → State → UserReducer
   - Verify:
     ```javascript
     {
       username: "firstname.lastname",  // @domain removed
       email: "firstname.lastname@accenture.com",
       roles: ["312826-RIAI-marketplace-N-user", ...]
     }
     ```

---

### **PART 2: Session Management** (60 seconds)

#### Minute 0:00 - Session Start
```
✅ Session started - will expire in 1 minutes
⏰ Current time: 14:30:00
```

#### Minute 0:30 - Session Warning
```
⚠️ Session expires in 30 seconds
⏰ Current time: 14:30:30
```

#### Minute 0:50 - Final Warning
```
⚠️ Session expires in 10 seconds
⏰ Current time: 14:30:50
```

#### Minute 1:00 - Session Expiry
```
❌ Session expired or token refresh failed, logging out...
🔄 Redirecting to login page
⏰ Current time: 14:31:00
```

**What happens:**
1. User is redirected to Keycloak login
2. All local storage/session storage cleared
3. Redux user state cleared
4. No prompts or confirmations shown

---

### **PART 3: Token Refresh Flow** (Background, every 60 seconds)

#### Automatic Token Refresh
Every 60 seconds, the app checks if token needs refresh:

```javascript
// If token expires in < 70 seconds, refresh it
Token refreshed proactively
```

**Console logs during active session:**
```
// Every 60 seconds
Token was refreshed successfully
// OR
Token is still valid, no refresh needed
```

**To observe:**
1. Keep console open
2. Watch for refresh logs every 60 seconds
3. Check Network tab → Filter "token" → See refresh requests

---

### **PART 4: Role-Based Persona Access**

#### Role Mapping:

| Keycloak Role | Available Personas |
|---------------|-------------------|
| `312826-RIAI-marketplace-N-admin` | All (Consumer, Employee, Engineering, Org Admin) |
| `312826-RIAI-marketplace-N-contributor` | Employee, Engineering |
| `312826-RIAI-marketplace-N-user` | Employee only |

#### Demo Steps:

1. **Click Avatar** (top right corner with initials)
2. **View Available Personas** based on your role
3. **Switch Persona:**
   - Click "Engineering" → Navigates to `/ppl-reinv-engineering`
   - Click "Employee" → Navigates to `/ppl-reinv`
   - Click "Org Admin" → Navigates to `/ppl-reinv-orgadmin`
   - Click "Consumer" → Navigates to `/ppl-reinv-consumer`

4. **Verify Persona Switch:**
   - URL changes
   - Welcome message updates
   - Sidebar filters reset
   - Content adapts to persona

---

### **PART 5: Manual Logout Flow**

#### Step 1: Initiate Logout
1. Click **Avatar** (top right)
2. Click **"Logout"** (red text with LogOut icon)

#### Step 2: Logout Process
**Console logs:**
```
Logout initiated...
```

**What happens:**
1. Redux user state cleared (`dispatch(setUser(null))`)
2. Session storage cleared (`clearSession()`)
3. Keycloak SSO logout triggered
4. Redirect to: `https://fullstackdecdev.gvsmb.com/riai/marketplace-ui#/ppl-reinv`

#### Step 3: Post-Logout
1. **Expected:** Keycloak logout page or direct redirect
2. User must log in again to access app
3. Previous session completely cleared

---

### **PART 6: User Data Extraction**

#### Before Extraction (Keycloak Token):
```javascript
{
  preferred_username: "firstname.lastname@accenture.com",
  email: "firstname.lastname@accenture.com",
  realm_access: {
    roles: [
      "312826-RIAI-marketplace-N-user",
      "offline_access",
      "uma_authorization"
    ]
  }
}
```

#### After Extraction (App State):
```javascript
{
  username: "firstname.lastname",  // ✅ @accenture.com removed
  email: "firstname.lastname@accenture.com",
  roles: [
    "312826-RIAI-marketplace-N-user",
    "offline_access",
    "uma_authorization"
  ]
}
```

**Code:**
```javascript
const extractUserData = (tokenParsed) => {
  const fullUsername = tokenParsed.preferred_username || tokenParsed.email || '';
  const username = fullUsername.split('@')[0];  // Remove @domain
  
  return {
    username,
    email: tokenParsed.email,
    roles: tokenParsed.realm_access?.roles || []
  };
};
```

---

## 🎬 Complete Demo Timeline (90 seconds)

### 0:00 - 0:15 | Initial Login
- Open app → Loading spinner → Redirect to Keycloak → Login

### 0:15 - 0:30 | Dashboard Load
- Post-login redirect → Dashboard loads → User data extracted
- Show Redux state with username and roles

### 0:30 - 0:45 | Persona Navigation
- Click avatar → Show available personas based on roles
- Switch to "Engineering" persona → Show URL change

### 0:45 - 1:00 | Token Refresh
- Show console logs of automatic token refresh
- Highlight "Token refreshed proactively" message

### 1:00 - 1:15 | Session Expiry Warning
- Point out "Session expires in 30 seconds" warning in console
- Count down to expiry

### 1:15 - 1:30 | Session Expiry
- Session expires → Automatic logout → Redirect to Keycloak
- No prompts or confirmations shown (silent logout)

### 1:30 - 1:45 | Manual Logout
- Log back in → Click avatar → Click "Logout"
- Show Keycloak SSO logout → Redirect to login

---

## 🔍 Key Inspection Points

### 1. Browser Console
**Open:** F12 → Console tab

**Key logs to watch:**
```
✅ Initializing Keycloak...
✅ User authenticated successfully
✅ Session started - will expire in 1 minutes
⏰ Token refreshed proactively (every 60s)
⚠️ Session expires in 30 seconds
❌ Session expired or token refresh failed, logging out...
```

### 2. Redux DevTools
**Open:** F12 → Redux tab

**State to inspect:**
```javascript
state.UserReducer = {
  username: "firstname.lastname",
  email: "firstname.lastname@accenture.com",
  roles: ["312826-RIAI-marketplace-N-user"]
}
```

### 3. Network Tab
**Open:** F12 → Network tab

**Requests to watch:**
- `/auth/realms/.../protocol/openid-connect/token` - Token refresh
- `/auth/realms/.../protocol/openid-connect/logout` - Logout
- GraphQL queries with Authorization header

### 4. Application Storage
**Open:** F12 → Application tab → Storage

**Session Storage:**
```
session_start_time: 1735123456789
```

**Local Storage:**
- Keycloak tokens (managed by keycloak-js)

---

## 🎯 Demo Talking Points

### Security Features
1. **PKCE (Proof Key for Code Exchange):** Enhanced OAuth2 security for SPAs
2. **SSO Integration:** Single Sign-On with Microsoft Azure AD via Keycloak
3. **Token Refresh:** Automatic refresh prevents session interruption
4. **Silent Logout:** No prompts on session expiry - seamless UX

### Session Management
1. **1-minute timeout:** (Testing mode - production will be 1 hour)
2. **Proactive checks:** Session validity checked every 10 seconds
3. **Warnings:** Console warnings at 30, 20, 10 seconds before expiry
4. **Graceful expiry:** Automatic redirect, no data loss

### Role-Based Access
1. **Keycloak Roles:** Centralized role management in Keycloak
2. **Persona Mapping:** Roles determine available personas
3. **Dynamic UI:** Persona dropdown shows only authorized views
4. **Route Protection:** Backend APIs validate roles via JWT

### User Experience
1. **Auto-redirect:** No manual login button needed
2. **Personalization:** "Welcome back, [FirstName]"
3. **Username Cleanup:** @domain removed for cleaner display
4. **Smooth Navigation:** Persona switching without re-authentication

---

## 📊 Configuration Summary

### Current Settings (Testing Mode)

| Setting | Value | Location |
|---------|-------|----------|
| Session Duration | 1 minute | `AuthProvider.js` line 8 |
| Token Refresh Interval | 60 seconds | `AuthProvider.js` line 119 |
| Session Check Interval | 10 seconds | `AuthProvider.js` line 131 |
| Token Min Validity | 70 seconds | `AuthProvider.js` line 122 |
| Session Warning | 30 seconds | `AuthProvider.js` line 138 |

### Production Settings (To Enable)

```javascript
// In AuthProvider.js
const SESSION_DURATION = 60 * 60 * 1000; // 1 hour
```

---

## 🐛 Troubleshooting

### Issue: Stuck on "Loading authentication..."
**Solution:** 
- Check console for errors
- Verify Keycloak configuration in `keycloak.js`
- Check Network tab for failed requests
- Clear browser cache and retry

### Issue: Session expires immediately
**Solution:**
- Check `SESSION_DURATION` is set to `60 * 1000` (1 minute for testing)
- Verify `session_start_time` in sessionStorage
- Check console for "Session started" log

### Issue: Token refresh fails
**Solution:**
- Verify Keycloak refresh token is valid
- Check Network tab for 401 errors
- Ensure Keycloak realm settings allow token refresh

### Issue: Wrong personas showing
**Solution:**
- Check Redux state → `UserReducer.roles`
- Verify Keycloak role assignments
- Confirm role mapping in `PPLReInvented.js` lines 449-453

---

## 🎓 Q&A Preparation

### Q: Why 1-minute session for testing?
**A:** Makes it easy to demo session expiry without waiting 1 hour. Production will use 1-hour sessions.

### Q: What happens if user closes browser during session?
**A:** Session is stored in `sessionStorage`, so it's cleared on browser close. User must log in again.

### Q: Can users extend their session?
**A:** Yes, any activity during the session will trigger token refresh, keeping the session alive. The 1-minute timer only starts once and doesn't reset on activity.

### Q: How is this different from Keycloak's session?
**A:** This is an **app-level session** (1 minute/1 hour) independent of Keycloak's SSO session (~30 minutes idle). Our app session is stricter for security.

### Q: What if token refresh fails?
**A:** User is immediately logged out and redirected to login. No stale tokens are kept.

### Q: Are roles validated on the backend too?
**A:** Yes, the backend validates JWT tokens and checks roles before processing any request. Frontend role checks are just for UX.

---

## ✅ Demo Checklist

Before starting demo:
- [ ] Clear browser cache
- [ ] Close all browser tabs
- [ ] Open DevTools (F12)
- [ ] Open Console tab
- [ ] Open Redux DevTools
- [ ] Have Keycloak credentials ready
- [ ] Note down demo timeline
- [ ] Test login flow once
- [ ] Verify session timeout works
- [ ] Check all personas are accessible

During demo:
- [ ] Show console logs as they appear
- [ ] Point out Redux state changes
- [ ] Highlight Network requests
- [ ] Explain security features
- [ ] Demonstrate persona switching
- [ ] Show session expiry countdown
- [ ] Demonstrate manual logout

After demo:
- [ ] Answer questions
- [ ] Show configuration files if needed
- [ ] Discuss production settings
- [ ] Address security concerns

---

## 🔗 Related Files

- **AuthProvider:** `312826_mkp-ui/source/src/helpers/auth/AuthProvider.js`
- **Keycloak Config:** `312826_mkp-ui/source/src/helpers/auth/keycloak.js`
- **Session Manager:** `312826_mkp-ui/source/src/helpers/auth/sessionManager.js` (removed - logic moved to AuthProvider)
- **Token Service:** `312826_mkp-ui/source/src/helpers/auth/tokenService.js`
- **Main App:** `312826_mkp-ui/source/src/App.js`
- **Dashboard:** `312826_mkp-ui/source/src/pages/PPLReInvented.js`

---

## 📝 Notes

- Username is displayed without @domain for cleaner UX
- Roles array includes Keycloak default roles (offline_access, uma_authorization)
- Persona dropdown filters based on role permissions
- Logout triggers full SSO logout (affects all apps using same Keycloak realm)
- Session warnings only appear in console (no UI alerts to avoid disruption)

---

**Demo Duration:** ~90 seconds  
**Audience Level:** Technical (DevOps, Security, Engineering leads)  
**Prerequisites:** Understanding of OAuth2, JWT, SSO concepts

---

*Last Updated: [Current Date]*  
*Version: 1.0*  
*Testing Mode: 1-minute session timeout active*
