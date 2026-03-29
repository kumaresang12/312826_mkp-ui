/* eslint-disable */
import * as type from "../action-types";

// const initialState = {
//     username: "",
//     email: "",
//     roles: [],
//     groups: [],
//     isAuthenticated: false,
//     userLoaded: false,
//     enterpriseId: "",
//     sessionId:""
// };
const initialState = {
    username: "binod.c.kumar",
    email: "binod.c.kumar@accenture.com",
    roles: [
            "uma_authorization",
            "default-roles-devopsplatform",
            "contribution-contributor",
            "contribution-admin",
            "offline_access",
            "admin",
            "sreadmin",
            "contribution-reviewer"
        ],
    groups: [
        "/DefaultProject",
        "/Engineering",
        "/Finance",
        "/Global",
        "/cloveui-group"
    ],
    isAuthenticated: true,
    userLoaded: false,
    enterpriseId: "",
    sessionId:""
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
