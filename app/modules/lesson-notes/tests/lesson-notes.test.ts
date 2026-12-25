import { describe, it, expect } from "vitest";
import { describeNoteDraft } from "../index";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

const saved = {
  body: "Generics keep the type",
  updatedAt: "2026-12-24T10:00:00Z",
};

describe("describeNoteDraft", () => {
  it("reports an empty editor with nothing saved", () => {
    const result = describeNoteDraft({ draft: "", saved: null, saving: false });
    expect(result).toEqual({
      length: 0,
      max: MAX_NOTE_LENGTH,
      tooLong: false,
      canSave: false,
      status: { kind: "empty" },
    });
  });

  it("does not allow saving whitespace only", () => {
    const result = describeNoteDraft({
      draft: "   ",
      saved: null,
      saving: false,
    });
    expect(result.canSave).toBe(false);
    expect(result.status).toEqual({ kind: "empty" });
  });

  it("does not offer to save a cleared note, which the server would reject, and says so", () => {
    const result = describeNoteDraft({ draft: "  ", saved, saving: false });
    expect(result.canSave).toBe(false);
    expect(result.status).toEqual({ kind: "cleared" });
  });

  it("lets a new note be saved", () => {
    const result = describeNoteDraft({
      draft: "first",
      saved: null,
      saving: false,
    });
    expect(result.canSave).toBe(true);
    expect(result.status).toEqual({ kind: "unsaved" });
    expect(result.length).toBe(5);
  });

  it("shows the saved time when the draft matches the saved note", () => {
    const result = describeNoteDraft({
      draft: saved.body,
      saved,
      saving: false,
    });
    expect(result.canSave).toBe(false);
    expect(result.status).toEqual({
      kind: "saved",
      updatedAt: saved.updatedAt,
    });
  });

  it("ignores surrounding whitespace the server would trim", () => {
    const result = describeNoteDraft({
      draft: `  ${saved.body}\n`,
      saved,
      saving: false,
    });
    expect(result.canSave).toBe(false);
    expect(result.status.kind).toBe("saved");
  });

  it("marks an edited note as unsaved", () => {
    const result = describeNoteDraft({
      draft: `${saved.body}!`,
      saved,
      saving: false,
    });
    expect(result.canSave).toBe(true);
    expect(result.status).toEqual({ kind: "unsaved" });
  });

  it("allows a note of exactly the limit", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH);
    const result = describeNoteDraft({ draft, saved: null, saving: false });
    expect(result.tooLong).toBe(false);
    expect(result.canSave).toBe(true);
  });

  it("counts the trimmed text, which is what the limit applies to", () => {
    const draft = `${"a".repeat(MAX_NOTE_LENGTH)}\n  `;
    const result = describeNoteDraft({ draft, saved: null, saving: false });
    expect(result.length).toBe(MAX_NOTE_LENGTH);
    expect(result.tooLong).toBe(false);
    expect(result.canSave).toBe(true);
  });

  it("blocks a note over the limit", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH + 1);
    const result = describeNoteDraft({ draft, saved: null, saving: false });
    expect(result.tooLong).toBe(true);
    expect(result.canSave).toBe(false);
    expect(result.status).toEqual({ kind: "too-long" });
    expect(result.length).toBe(MAX_NOTE_LENGTH + 1);
  });

  it("shows saving and blocks a second save while one is in flight", () => {
    const result = describeNoteDraft({ draft: "new", saved, saving: true });
    expect(result.canSave).toBe(false);
    expect(result.status).toEqual({ kind: "saving" });
  });

  it("shows the server's error over the other states", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH + 1);
    const result = describeNoteDraft({
      draft,
      saved,
      saving: false,
      error: { message: "Not saved", draft },
    });
    expect(result.status).toEqual({ kind: "error", message: "Not saved" });
  });

  it("drops the error once the draft it was about has been edited", () => {
    const result = describeNoteDraft({
      draft: "edited after the failed save",
      saved,
      saving: false,
      error: { message: "Not saved", draft: "what was sent" },
    });
    expect(result.status).toEqual({ kind: "unsaved" });
  });

  it("lets saving win over a stale error", () => {
    const result = describeNoteDraft({
      draft: "x",
      saved,
      saving: true,
      error: { message: "old", draft: "x" },
    });
    expect(result.status).toEqual({ kind: "saving" });
  });
});
