"use client";

import { createContext, useContext } from "react";

export type UploadTracker = {
  /** Call when an upload starts/ends; the form's submit button stays disabled while any upload runs. */
  begin: () => void;
  end: () => void;
  /** Increments after every successful save, so fields know their fresh uploads are now committed. */
  savedVersion: number;
  /** Fields that change without a native input event (uploads, removed photos) report it here. */
  markDirty: () => void;
  /** Uploads not yet saved with the form: deleted from Storage if the editor leaves without saving. */
  addUnsaved: (url: string) => void;
  removeUnsaved: (url: string) => void;
};

export const UploadContext = createContext<UploadTracker>({
  begin: () => {},
  end: () => {},
  savedVersion: 0,
  markDirty: () => {},
  addUnsaved: () => {},
  removeUnsaved: () => {},
});

export const useUploadTracker = () => useContext(UploadContext);
