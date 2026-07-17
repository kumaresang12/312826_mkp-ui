/* eslint-disable */
import * as type from "../action-types";

const initialState = {
    username: "kiruthiga.kumaran",
   email: "kiruthiga.kumaran@accenture.com",
   roles: [
           "uma_authorization",
           "default-roles-devopsplatform",
           "contribution-contributor",
           "contribution-admin",
           "offline_access",
           "admin",
           "sreadmin",
           "contributor",
           "reviewer",
           "contribution-reviewer",
            "312826-RIAI-marketplace-N-admin",
"312826-RIAI-marketplace-N-contributor",
"312826-RIAI-marketplace-N-reviewer",
"312826-RIAI-marketplace-N-user"
       ],
   groups: [
       "/DefaultProject",
       "/Engineering",
       "/Finance",
       "/Global",
       "/cloveui-group",
       "/reviewer"
   ],
   isAuthenticated: true,
   userLoaded: false
};

const UserReducer = (state = initialState, action) => {
    switch (action.type) {

        case type.SET_USER_DATA:
            return {
                ...state,
                username: action.payload.username,
                email: action.payload.email,
                roles: action.payload.roles,
                groups: action.payload.groups,
                isAuthenticated: action.payload.isAuthenticated,
                userLoaded: true
            };

        case type.USER_AUTH_FAILED:
            return {
                ...state,
                isAuthenticated: false,
                userLoaded: true
            };
        
        case type.ENTERPRISE_ID:
            return { ...state,  enterpriseId: action.enterpriseId};
        case type.SESSIONID:
            return { ...state, sessionId: action.sessionId };

        default:
            return state;
    }
};

export default UserReducer;