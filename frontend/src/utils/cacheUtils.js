/**
 * Utility functions for caching calculation results
 */

/**
 * Generate a consistent cache key for the model and parameters
 * @param {string} modelId - The model ID (e.g., 'black-scholes')
 * @param {object} params - The parameters used for calculation
 * @returns {string} A unique cache key
 */
export const generateCacheKey = (modelId, params) => {
  // Round values to reduce unnecessary cache misses
  const roundedParams = {};
  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === 'number') {
      roundedParams[key] = Math.round(value * 10000) / 10000; // Round to 4 decimal places
    } else {
      roundedParams[key] = value;
    }
  });
  
  return `${modelId}-${JSON.stringify(roundedParams, Object.keys(roundedParams).sort())}`;
};

/**
 * Save a calculation result to localStorage
 * @param {string} modelId - The model ID
 * @param {object} params - The parameters used
 * @param {object} result - The calculation result to cache
 */
export const cacheResult = (modelId, params, result) => {
  try {
    const cacheKey = generateCacheKey(modelId, params);
    localStorage.setItem(cacheKey, JSON.stringify(result));
    
    // Also update the cache index to track what's in the cache
    updateCacheIndex(cacheKey);
  } catch (error) {
    console.warn('Failed to cache result:', error);
  }
};

/**
 * Get a cached calculation result if available
 * @param {string} modelId - The model ID
 * @param {object} params - The parameters used
 * @returns {object|null} The cached result or null if not found
 */
export const getCachedResult = (modelId, params) => {
  try {
    const cacheKey = generateCacheKey(modelId, params);
    const cachedItem = localStorage.getItem(cacheKey);
    
    if (cachedItem) {
      // Update access timestamp
      updateCacheIndex(cacheKey);
      return JSON.parse(cachedItem);
    }
    return null;
  } catch (error) {
    console.warn('Failed to retrieve cached result:', error);
    return null;
  }
};

/**
 * Update the cache index with access timestamp
 * @param {string} cacheKey - The cache key to update
 */
const updateCacheIndex = (cacheKey) => {
  try {
    const cacheIndex = JSON.parse(localStorage.getItem('cacheIndex') || '{}');
    cacheIndex[cacheKey] = {
      accessedAt: Date.now(),
      accessCount: (cacheIndex[cacheKey]?.accessCount || 0) + 1
    };
    localStorage.setItem('cacheIndex', JSON.stringify(cacheIndex));
  } catch (error) {
    console.warn('Failed to update cache index:', error);
  }
};

/**
 * Clean up old or infrequently used cache entries
 */
export const cleanupCache = () => {
  try {
    const cacheIndex = JSON.parse(localStorage.getItem('cacheIndex') || '{}');
    const now = Date.now();
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
    
    let updated = false;
    Object.entries(cacheIndex).forEach(([key, metadata]) => {
      // Remove entries older than a week and accessed less than 5 times
      if (metadata.accessedAt < oneWeekAgo && metadata.accessCount < 5) {
        localStorage.removeItem(key);
        delete cacheIndex[key];
        updated = true;
      }
    });
    
    if (updated) {
      localStorage.setItem('cacheIndex', JSON.stringify(cacheIndex));
    }
  } catch (error) {
    console.warn('Failed to clean up cache:', error);
  }
};
