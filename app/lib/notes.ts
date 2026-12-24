import { z } from "zod";

export const MAX_NOTE_LENGTH = 2000;

/** A Note body: plain text, trimmed, and refused rather than truncated when too long. */
export const noteBodySchema = z
  .string()
  .trim()
  .max(
    MAX_NOTE_LENGTH,
    `Note must be ${MAX_NOTE_LENGTH.toLocaleString("en-US")} characters or fewer`
  );
