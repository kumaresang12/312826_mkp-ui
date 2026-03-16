/* eslint-disable */
// change accordingly
import * as type from '../action-types';

// solutionDetails is just for reference. remove it if you are integrating actual code
const initialState = {
  allAssetsDetails: [],
  selectedFavorite: [],
};

const reducerCommon = (state = initialState, action) => {
  switch (action.type) {
    case type.ALL_ASSETS_DETAILS:
      return { ...state, allAssetsDetails: action.allAssetsDetails };
    case type.SELECTED_FAVORITE:
      return { ...state, selectedFavorite: action.selectedFavorite };
    default:
      return state;
  }
};
export default reducerCommon;
