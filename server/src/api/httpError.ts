/** An error the API layer raises directly (e.g. request validation) with an explicit HTTP status, as opposed to a service/model error the error-handling middleware has to infer a status for. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}
