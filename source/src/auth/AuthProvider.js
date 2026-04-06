import React, { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
// import { fetchUserData } from "./User";
import LoaderComponent from "../shared-components/LoaderComponent";

const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { isAuthenticated, userLoaded } =
    useSelector((state) => state.UserReducer);

  const apiUrl = process.env?.API_URL;
  const auth_basePath = process.env?.AUTH_BASE_PATH;
  const redirectRef = useRef(false);

  // Fetch user data once
  useEffect(() => {
    if (!apiUrl || userLoaded) return;
    // dispatch(fetchUserData());
  }, [dispatch, apiUrl, userLoaded]);

  // Redirect to Keycloak ONLY ONCE
  useEffect(() => {
    if (!userLoaded || !apiUrl) return;

    if (isAuthenticated === false && !redirectRef.current) {
        redirectRef.current = true;
        window.location.href = `${apiUrl}/${auth_basePath}/login`;
    }
  }, [userLoaded, isAuthenticated, apiUrl, auth_basePath]);

  // Loader while auth check is running
  if (!userLoaded) return <LoaderComponent />;

  // Render app only if authenticated
  return isAuthenticated ? children : <LoaderComponent />;
};

export default AuthProvider;
 