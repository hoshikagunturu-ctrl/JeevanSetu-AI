export class ApiError extends Error {
  /**
   * @param {number} status
   * @param {string} code
   * @param {string} message
   * @param {{ retryable?: boolean, teluguMessage?: string }} [options]
   */
  constructor(status, code, message, options = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryable = Boolean(options.retryable);
    this.teluguMessage = options.teluguMessage;
  }
}

export function serializeError(err) {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      body: {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          teluguMessage: err.teluguMessage,
          retryable: err.retryable,
        },
      },
    };
  }

  return {
    status: 500,
    body: {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred while processing the voice request.',
        retryable: true,
      },
    },
  };
}
