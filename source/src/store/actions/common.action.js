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
  return {
    type: type.ALL_ASSETS_DETAILS,
    allAssetsDetails
  }
};

export const setSelectedFavorite = (selectedFavorite) => {
  return {
    type: type.SELECTED_FAVORITE,
    selectedFavorite
  }
};

export const setAllMcpDetails = (allMcpDetails) => {
  return {
    type: type.ALL_MCP_DETAILS,
    allMcpDetails
  }
};

export const setAllSkillDetails = (allSkillDetails) => {
  return {
    type: type.ALL_SKILL_DETAILS,
    allSkillDetails
  }
};

export const setEnterpriseId = (enterpriseId) => {
  return {
    type: type.ENTERPRISE_ID,
    enterpriseId
  }
};

export const setSessionId = (sessionId) => {
  return {
    type: type.SESSIONID,
    sessionId
  }
};

export const setValidatorStatusMap = (validatorStatusMap) => {
  return {
    type: type.VALIDATOR_STATUS_MAP,
    validatorStatusMap
  }
};

export const setImageGenerationStatusMap = (imageGenerationStatusMap) => {
  return {
    type: type.IMAGE_GENERATION_STATUS_MAP,
    imageGenerationStatusMap
  }
};

export const setCurrentLanguage = (currentLang) => {
  return {
    type: type.CURRENT_LANG,
    currentLang
  }
};

export const setCurrentProject = (currentProjectId) => {
    return {
        type: type.SET_CURRENT_PROJECT,
        currentProjectId
    };
};

export const setUserProjects = (userProjects) => {
    return {
        type: type.SET_USER_PROJECTS,
        userProjects
    };
};

export const setCatalogConfig = (catalogConfig) => {
  return {
    type: type.SET_CATALOG_CONFIG,
    catalogConfig
  };
};

export const setCatalogSections = (catalogSections) => {
  return {
    type: type.SET_CATALOG_SECTIONS,
    catalogSections
  };
};

export const setSectionPolicies = (sectionPolicies) => {
  return {
    type: type.SET_SECTION_POLICIES,
    sectionPolicies
  };
};

export const setDisplayCardFields = (displayCardFields) => {
  return {
    type: type.SET_DISPLAY_CARD_FIELDS,
    displayCardFields
  };
};

export const setRefetchAllAgents = (refetchAllAgents) => {
  return {
    type: type.REFETCH_ALL_AGENTS,
    refetchAllAgents
  };
};

export const setRefetchAllMcps = (refetchAllMcps) => {
  return {
    type: type.REFETCH_ALL_MCPS,
    refetchAllMcps
  };
};

export const setRefetchAllSkills = (refetchAllSkills) => {
  return {
    type: type.REFETCH_ALL_SKILLS,
    refetchAllSkills
  };
};

export const setAllDataProductDetails = (allDataProductDetails) => {
  return {
    type: type.ALL_DATA_PRODUCT_DETAILS,
    allDataProductDetails
  };
};

export const setRefetchAllDataProducts = (refetchAllDataProducts) => {
  return {
    type: type.REFETCH_ALL_DATA_PRODUCTS,
    refetchAllDataProducts
  };
};