import * as type from '../action-types';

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

export const setAllMcpDetails = (allMcpDetails) => {
    return{
        type: type.ALL_MCP_DETAILS,
        allMcpDetails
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

export const setImageGenerationStatusMap = (imageGenerationStatusMap) => {
    return{
        type: type.IMAGE_GENERATION_STATUS_MAP,
        imageGenerationStatusMap
    }
};

export const setCurrentLanguage = (currentLang) => {
    return{
        type: type.CURRENT_LANG,
        currentLang
    }
};