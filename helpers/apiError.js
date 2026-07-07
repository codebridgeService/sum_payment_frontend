// src/helpers/apiError.js

export function getApiErrorMessage(error, fallback = "មានបញ្ហាបច្ចេកទេស") {
    if (!error) return fallback;
  
    if (typeof error === "string") {
      return error;
    }
  
    if (error?.data?.message) {
      return error.data.message;
    }
  
    if (error?.response?.data?.message) {
      return error.response.data.message;
    }
  
    if (error?.message) {
      return error.message;
    }
  
    return fallback;
  }
  
  export function isUnauthorizedError(error) {
    return error?.status === 401 || error?.response?.status === 401;
  }
  
  export function isNotFoundError(error) {
    return error?.status === 404 || error?.response?.status === 404;
  }
  
  export function isValidationError(error) {
    return error?.status === 422 || error?.response?.status === 422;
  }