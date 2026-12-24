// src/api/apiSlice.js
import axios, { AxiosRequestConfig } from "axios";
import { BASE_URL, USERS_URL } from "@/constants";
import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { setUserCredentials, logoutUser } from "@/slices/authSlice";
import { clearSubscriptions } from "@/slices/subscriptionsSlice";
import { RootState } from "@/app/store";
import { checkIfTokenNeedsRefresh } from "@/utils/tokenUtils";

// A custom baseQuery with error handling for 401
export const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
});

let refreshPromise: Promise<boolean> | null = null;

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  { skipReauth?: boolean }
> = async (args, api, extraOptions) => {
  // Requests like logout must reach the server as-is: no proactive refresh
  // (a failed refresh would redirect before the request is sent) and no
  // redirect on 401 (the caller handles the error).
  if (extraOptions?.skipReauth) {
    return baseQuery(args, api, {});
  }

  const state = api.getState() as RootState;
  const accessToken = state.auth.accessToken;
  const refreshToken = state.auth.refreshToken;
  const sessionVersion = state.auth.sessionVersion;

  if (accessToken && checkIfTokenNeedsRefresh(accessToken)) {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const refreshResult = await baseQuery(
            {
              url: `${USERS_URL}/refresh-token`,
              method: "POST",
              body: refreshToken ? { refreshToken } : {},
            },
            api,
            {}
          );

          const current = api.getState() as RootState;
          if (current.auth.sessionVersion !== sessionVersion) {
            return false;
          }

          if (refreshResult.data) {
            const responseData = refreshResult.data as { data?: any };
            api.dispatch(setUserCredentials(responseData?.data));
            return true;
          }

          api.dispatch(logoutUser("Session expired, please login again"));
          api.dispatch(clearSubscriptions());
          api.dispatch(apiSlice.util.resetApiState());
          window.location.href = "/login";
          return false;
        } finally {
          refreshPromise = null;
        }
      })();
    }

    const refreshed = await refreshPromise;
    if (!refreshed) {
      return {
        error: { status: 401, data: "Session expired, please login again" },
      };
    }
  }

  const result = await baseQuery(args, api, extraOptions);

  const latestState = api.getState() as RootState;
  if (
    result.error &&
    result.error.status === 401 &&
    Boolean(accessToken) &&
    latestState.auth.accessToken === accessToken &&
    latestState.auth.sessionVersion === sessionVersion
  ) {
    api.dispatch(logoutUser("Session expired, please login again"));
    api.dispatch(clearSubscriptions());
    api.dispatch(apiSlice.util.resetApiState());
    window.location.href = "/login";
  }

  return result;
};

// Define the custom base query
export const fetchBaseQueryWithProgress = ({
  baseUrl,
}: {
  baseUrl: string;
}): BaseQueryFn<
  {
    url: string;
    method: AxiosRequestConfig["method"];
    body?: any;
    headers?: Record<string, string>;
    onProgress?: (progress: number) => void;
  },
  unknown,
  FetchBaseQueryError
> => {
  return async (args, api, _extraOptions) => {
    const { url, method, body, headers, onProgress } = args;

    const state = api.getState() as RootState;
    const accessToken = state.auth.accessToken;

    const source = axios.CancelToken.source();

    try {
      const response = await axios({
        method,
        url: `${baseUrl}${url}`,
        data: body,
        headers: {
          ...headers,
          Authorization: `Bearer ${accessToken}`,
        },
        cancelToken: source.token,
        onUploadProgress: (progressEvent) => {
          if (onProgress) {
            const progress = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total || 1)
            );
            onProgress(progress);
          }
        },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data || error.message };
    }
  };
};

const dynamicBaseQuery: BaseQueryFn<
  {
    url: string;
    method?: AxiosRequestConfig["method"]; // Optional here
    body?: any;
    headers?: Record<string, string>;
    useProgress?: boolean;
    onProgress?: (progress: number) => void;
    skipReauth?: boolean;
  },
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const {
    url,
    method = "GET", // Default to 'GET'
    body,
    headers = {},
    useProgress,
    onProgress,
    skipReauth,
  } = args;

  if (useProgress) {
    return fetchBaseQueryWithProgress({ baseUrl: BASE_URL })(
      { url, method, body, headers, onProgress },
      api,
      extraOptions
    );
  }

  return baseQueryWithReauth({ url, method, body, headers }, api, {
    ...(extraOptions as object),
    skipReauth,
  });
};

export const apiSlice = createApi({
  baseQuery: dynamicBaseQuery,
  tagTypes: [
    "Comment",
    "Like",
    "User",
    "Playlist",
    "Subscription",
    "Tweet",
    "Video",
    "WatchLater",
  ],
  endpoints: (_builder) => ({}),
});
