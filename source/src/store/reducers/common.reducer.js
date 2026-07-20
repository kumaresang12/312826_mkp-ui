/* eslint-disable */
// just an example, delete when actual code written
import * as type from '../action-types';

const initialState = {
  allAssetsDetails: [],
  };

const reducerCommon = (state = initialState, action) => {
  switch (action.type) {
    case type.ALL_ASSETS_DETAILS:
      return { ...state, allAssetsDetails: action.allAssetsDetails };
    
      default:
      return state;
  }
};

export default reducerCommon;