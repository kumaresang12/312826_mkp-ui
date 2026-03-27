import * as type from '../action-types';

export const setUser = (user) => {
    const payload = user
        ? {
            username: user.username || "",
            email: user.email || "",
            roles: user.roles || [],
            groups: user.groups || [],
            isAuthenticated: user.isAuthenticated ?? true,
        }
        : {
            username: "",
            email: "",
            roles: [],
            groups: [],
            isAuthenticated: false,
        };

    return {
        type: type.SET_USER_DATA,
        payload
    };
};

export const setAllAssetsDetails = (allAssetsDetails) => {
    return{
        type: type.ALL_ASSETS_DETAILS,
        allAssetsDetails
    }
};

export const setSelectedFavorite = (selectedFavorite) => {
    return{
        type: type.SELECTED_FAVORITE,
        selectedFavorite
    }
};

export const setEnterpriseId = (enterpriseId) => {
    return{
        type: type.ENTERPRISE_ID,
        enterpriseId
    }
};

export const setSessionId = (sessionId) => {
    return{
        type: type.SESSIONID,
        sessionId
    }
};

export const setValidatorStatusMap = (validatorStatusMap) => {
    return{
        type: type.VALIDATOR_STATUS_MAP,
        validatorStatusMap
    }
};