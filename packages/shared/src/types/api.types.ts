export type ApiErrorBody = {
  error: string;
  details?: unknown;
};

export type ApiOk<T> = T;

export type ListResponse<T> = {
  items: T[];
};
