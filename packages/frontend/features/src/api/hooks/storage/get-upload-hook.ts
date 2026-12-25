"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getUploadAction } from "../../actions/storage/get-upload-action";
import { queryKeys } from "../../query-keys";

/** Which parts arrived. Never cached: another tab may be sending more. */
export function useGetUpload(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.uploads.detail(id ?? ""),
    queryFn: () => unwrap(getUploadAction(id ?? "")),
    enabled: !!id,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
