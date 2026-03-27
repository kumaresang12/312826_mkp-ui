/* eslint-disable */
// change accordingly
import * as type from '../action-types';

// solutionDetails is just for reference. remove it if you are integrating actual code
const initialState = {
  allAssetsDetails: [],
  selectedFavorite: [],
  validatorStatusMap: {},
  currentLang: "",
};

const reducerCommon = (state = initialState, action) => {
  switch (action.type) {
    case type.ALL_ASSETS_DETAILS:
      return { ...state, allAssetsDetails: action.allAssetsDetails };
    case type.SELECTED_FAVORITE:
      return { ...state, selectedFavorite: action.selectedFavorite };
    case type.VALIDATOR_STATUS_MAP: {
      const { contribution_id, validation_id, status, timestamp, message } = action.validatorStatusMap;

      return {
        ...state,
        validatorStatusMap: {
          ...state.validatorStatusMap,
          [contribution_id]: {
            ...(state.validatorStatusMap[contribution_id] || {}),
            [validation_id]: {
              ["status"]: status,
              ["message"]: message,
              ["timestamp"]: timestamp
            }
          }
        }
      };
    }
    case type.CURRENT_LANG:
      return { ...state, currentLang: action.currentLang };
    default:
      return state;
  }
};
export default reducerCommon;
