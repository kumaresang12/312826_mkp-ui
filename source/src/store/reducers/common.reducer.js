/* eslint-disable */
// change accordingly
import * as type from '../action-types';

const initialState = {
  allAssetsDetails: [],
  allMcpDetails: [],
  allSkillDetails: [],
  selectedFavorite: [],
  validatorStatusMap: {},
  imageGenerationStatusMap: {
    byContribution: {},
    byAgent: {},
    latest: null,
  },
  currentLang: "",
  catalogConfig: [],
  catalogSections: [],
  sectionPolicies: {},
  displayCardFields: {},
  refetchAllAgents: null,
  refetchAllMcps: null,
  refetchAllSkills: null,
  allDataProductDetails: [],
  refetchAllDataProducts: null,
  allPluginsDetails: [],
  refetchAllPlugins: null,
};

const reducerCommon = (state = initialState, action) => {
  switch (action.type) {
    case type.ALL_ASSETS_DETAILS:
      return { ...state, allAssetsDetails: action.allAssetsDetails };
    case type.ALL_MCP_DETAILS:
      return { ...state, allMcpDetails: action.allMcpDetails };
    case type.SELECTED_FAVORITE:
      return { ...state, selectedFavorite: action.selectedFavorite };
    case type.ALL_SKILL_DETAILS:
      return { ...state, allSkillDetails: action.allSkillDetails };
    case type.ALL_PLUGIN_DETAILS:
      return { ...state, allPluginsDetails: action.allPluginsDetails };

    case type.VALIDATOR_STATUS_MAP: {
      const { contribution_id, validation_id, status, timestamp, message } = action.validatorStatusMap;

      return {
        ...state,
        validatorStatusMap: {
          ...state.validatorStatusMap,
          [contribution_id]: {
            ...(state.validatorStatusMap[contribution_id] || {}),
            [validation_id]: {
              status: status,
              message: message,
              timestamp: timestamp
            }
          }
        }
      };
    }
    case type.IMAGE_GENERATION_STATUS_MAP: {
      const {
        contribution_id,
        agent_id,
        status,
        image_name,
        port,
        timestamp,
      } = action.imageGenerationStatusMap || {};
      const normalizedEntry = {
        status: String(status || "").trim().toLowerCase() || "running",
        image_name: String(image_name || "").trim(),
        port: port != null ? String(port).trim() : "",
        timestamp: timestamp || Date.now(),
        contribution_id: contribution_id != null ? String(contribution_id) : "",
        agent_id: agent_id != null ? String(agent_id) : "",
      };
      return {
        ...state,
        imageGenerationStatusMap: {
          byContribution: contribution_id != null
            ? {
              ...(state.imageGenerationStatusMap?.byContribution || {}),
              [String(contribution_id)]: normalizedEntry,
            }
            : { ...(state.imageGenerationStatusMap?.byContribution || {}) },
          byAgent: agent_id != null
            ? {
              ...(state.imageGenerationStatusMap?.byAgent || {}),
              [String(agent_id)]: normalizedEntry,
            }
            : { ...(state.imageGenerationStatusMap?.byAgent || {}) },
          latest: normalizedEntry,
        }
      };
    }

    case type.CURRENT_LANG:
      return { ...state, currentLang: action.currentLang };

    case type.SET_CATALOG_CONFIG:
      return { ...state, catalogConfig: action.catalogConfig };

    case type.SET_CATALOG_SECTIONS:
      return { ...state, catalogSections: action.catalogSections };

    case type.SET_SECTION_POLICIES:
      return { ...state, sectionPolicies: action.sectionPolicies };

    case type.SET_DISPLAY_CARD_FIELDS:
      return { ...state, displayCardFields: action.displayCardFields };

    case type.REFETCH_ALL_AGENTS:
      return { ...state, refetchAllAgents: action.refetchAllAgents };

    case type.REFETCH_ALL_MCPS:
      return { ...state, refetchAllMcps: action.refetchAllMcps };

    case type.REFETCH_ALL_SKILLS:
      return { ...state, refetchAllSkills: action.refetchAllSkills };

    case type.ALL_DATA_PRODUCT_DETAILS:
      return { ...state, allDataProductDetails: action.allDataProductDetails };

    case type.REFETCH_ALL_DATA_PRODUCTS:
      return { ...state, refetchAllDataProducts: action.refetchAllDataProducts };
    case type.REFETCH_ALL_PLUGINS:
      return { ...state, refetchAllPlugins: action.refetchAllPlugins };

    default:
      return state;
  }
};

export default reducerCommon;