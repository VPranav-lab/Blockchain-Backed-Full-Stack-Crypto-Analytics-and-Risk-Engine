
import apiClient from "./apiClient";

export const mlApi = {
  // 1. Generate ML predictions
  predictPrice: async ({
    symbols,
    interval = "1h",
    horizon = 24,
    includePropagation = false,
    asOf,
  } = {}) => {
    const payload = {
      symbols: Array.isArray(symbols)
        ? symbols
        : [symbols].filter(Boolean),

      interval,
      horizon,
      includePropagation,
    };

    if (asOf != null) {
      payload.asOf = asOf;
    }

    try {
      const { data } = await apiClient.core.post(
        "/api/ml/price-prediction",
        payload
      );

      if (
        data?.ok !== true ||
        !Array.isArray(data?.result?.predictions)
      ) {
        return {
          ok: false,
          error: data?.error || "Invalid prediction response",
          requestId: data?.requestId,
        };
      }

      return {
        ok: true,
        result: data.result,
        requestId: data.requestId,
      };
    } catch (e) {
      return {
        ok: false,
        error:
          e?.response?.data?.error ||
          e?.message ||
          "ML prediction failed",

        status: e?.response?.status,
        requestId: e?.response?.data?.requestId,
      };
    }
  },

  // 2. Retrieve saved predictions
  getPredictions: async () => {
    const { data } = await apiClient.core.get(
      "/api/ml/predictions"
    );

    if (
      data?.ok !== true ||
      !Array.isArray(data?.items)
    ) {
      throw new Error(
        data?.error || "Invalid prediction history response"
      );
    }

    return data.items;
  },

  // 3. Retrieve complete history response
  // Preserves pagination metadata
  getPredictionHistory: async (params = {}) => {
    const { data } = await apiClient.core.get(
      "/api/ml/predictions",
      { params }
    );

    if (
      data?.ok !== true ||
      !Array.isArray(data?.items)
    ) {
      throw new Error(
        data?.error || "Invalid prediction history response"
      );
    }

    return {
      items: data.items,
      nextCursor: data.nextCursor ?? null,
      requestId: data.requestId,
    };
  },
};
