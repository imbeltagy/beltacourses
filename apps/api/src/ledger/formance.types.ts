export type FormanceVolumes = Record<
  string,
  { input: number; output: number; balance: number }
>;

export type FormanceTransaction = {
  id: number;
  reference?: string;
  postings: {
    source: string;
    destination: string;
    asset: string;
    amount: number;
  }[];
  metadata: Record<string, string>;
  timestamp: string;
  revertedAt?: string;
  /** Lists and single reads send it only with `expand=volumes`. */
  postCommitVolumes?: Record<string, FormanceVolumes>;
};

export type FormanceCursor<T> = {
  cursor: { pageSize: number; next?: string; previous?: string; data: T[] };
};

export type FormanceBulkResult = {
  data?: FormanceTransaction;
  errorCode?: string;
  errorDescription?: string;
};

export type FormanceErrorBody = {
  errorCode?: string;
  errorMessage?: string;
  /** A failed bulk request has one result per transaction instead. */
  data?: FormanceBulkResult[];
};
