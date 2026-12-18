/**
 * Parses Spring Boot ApiError responses (including fieldErrors) into a consistent UI structure.
 */
export function extractApiError(error, fallbackMessage = 'Request failed. Please try again.') {
  if (!error?.response) {
    return {
      status: 0,
      message: 'Unable to reach the SunShare server. Check that the backend is running.',
      fieldErrors: {}
    };
  }

  const data = error.response.data;
  if (typeof data === 'string') {
    return {
      status: error.response.status,
      message: data || fallbackMessage,
      fieldErrors: {}
    };
  }

  return {
    status: error.response.status,
    message: data?.message || data?.error || fallbackMessage,
    fieldErrors: data?.fieldErrors || {}
  };
}
