import { SET_USER_DATA, USER_AUTH_FAILED } from "../store/action-types";

export const fetchUserData = () => {
  return async (dispatch) => {
    const baseUrl = process.env?.API_URL;
    const auth_basePath = process.env?.AUTH_BASE_PATH;
    if (!baseUrl) {
      dispatch({ type: USER_AUTH_FAILED });
      return;
    }

    try {
      const response = await fetch(`${baseUrl}/${auth_basePath}/logindetails`, {
        credentials: "include",
      });

      if (!response.ok) {
        dispatch({ type: USER_AUTH_FAILED });
        return;
      }

      const responseData = await response.json();

      if (responseData?.status_code === 200) {
        const userData = responseData.data;

        dispatch({
          type: SET_USER_DATA,
          payload: {
            username: userData?.user
              ? userData.user.split("@")[0]
              : "",
            name: userData?.name || "",
            email: userData?.email,
            roles: userData?.roles || [],
            groups: userData?.groups || [],
            isAuthenticated: userData?.authenticated,
          },
        });
      } else {
        dispatch({ type: USER_AUTH_FAILED });
      }
    } catch (error) {
      dispatch({ type: USER_AUTH_FAILED });
    }
  };
};
 