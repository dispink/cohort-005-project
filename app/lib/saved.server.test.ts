import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";
import { UserRole } from "~/db/schema";
import { fakeNotifications } from "./notifications.fake.server";
import { approveRefundRequest, raiseRefundRequest } from "./refunds.server";
import {
  getNote,
  isBookmarked,
  listBookmarks,
  listNotes,
  saveNote,
  toggleBookmark,
} from "./saved.server";

const NOW = new Date(2026, 9, 6, 12, 0, 0);
const LATER = new Date(2026, 9, 6, 13, 0, 0);
const LATEST = new Date(2026, 9, 6, 14, 0, 0);

let db: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;
let studentId: number;
let otherStudentId: number;
let lessonA: number;
let lessonB: number;

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  studentId = base.user.id;
  otherStudentId = db
    .insert(schema.users)
    .values({
      name: "Other Student",
      email: "other@example.com",
      role: UserRole.Student,
    })
    .returning()
    .get().id;

  const module = db
    .insert(schema.modules)
    .values({ courseId: base.course.id, title: "Basics", position: 1 })
    .returning()
    .get();
  [lessonA, lessonB] = ["Lesson A", "Lesson B"].map(
    (title, i) =>
      db
        .insert(schema.lessons)
        .values({ moduleId: module.id, title, position: i + 1 })
        .returning()
        .get().id
  );
});

describe("toggling a Bookmark", () => {
  it("adds one, then removes it", () => {
    expect(toggleBookmark(db, studentId, lessonA, NOW)).toBe(true);
    expect(isBookmarked(db, studentId, lessonA)).toBe(true);

    expect(toggleBookmark(db, studentId, lessonA, LATER)).toBe(false);
    expect(isBookmarked(db, studentId, lessonA)).toBe(false);
  });

  it("leaves one Bookmark after an odd number of presses", () => {
    toggleBookmark(db, studentId, lessonA, NOW);
    toggleBookmark(db, studentId, lessonA, NOW);
    toggleBookmark(db, studentId, lessonA, NOW);

    expect(listBookmarks(db, studentId)).toHaveLength(1);
  });

  it("does not touch another Student's Bookmark", () => {
    toggleBookmark(db, otherStudentId, lessonA, NOW);

    expect(isBookmarked(db, studentId, lessonA)).toBe(false);
    toggleBookmark(db, studentId, lessonA, NOW);
    toggleBookmark(db, studentId, lessonA, NOW);
    expect(isBookmarked(db, otherStudentId, lessonA)).toBe(true);
  });

  it("has the database refuse a second Bookmark on the same Lesson", () => {
    const row = { userId: studentId, lessonId: lessonA };
    db.insert(schema.bookmarks).values(row).run();

    expect(() => db.insert(schema.bookmarks).values(row).run()).toThrow(
      /UNIQUE/
    );
  });
});

describe("saving a Note", () => {
  it("creates the Note with its body trimmed", () => {
    saveNote(db, studentId, lessonA, "  # not *Markdown*\nline two  ", NOW);

    expect(getNote(db, studentId, lessonA)).toMatchObject({
      body: "# not *Markdown*\nline two",
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
  });

  it("replaces the body and moves the last edited time on", () => {
    saveNote(db, studentId, lessonA, "First", NOW);
    saveNote(db, studentId, lessonA, "Second", LATER);

    expect(listNotes(db, studentId)).toHaveLength(1);
    expect(getNote(db, studentId, lessonA)).toMatchObject({
      body: "Second",
      createdAt: NOW.toISOString(),
      updatedAt: LATER.toISOString(),
    });
  });

  it("accepts exactly 2,000 characters", () => {
    expect(
      saveNote(db, studentId, lessonA, "x".repeat(2000), NOW)
    ).toMatchObject({ ok: true });
  });

  it("refuses 2,001 characters and keeps the existing Note", () => {
    saveNote(db, studentId, lessonA, "Keep me", NOW);

    expect(saveNote(db, studentId, lessonA, "x".repeat(2001), LATER)).toEqual({
      ok: false,
      error: "Note must be 2,000 characters or fewer",
    });
    expect(getNote(db, studentId, lessonA)?.body).toBe("Keep me");
  });

  it("deletes only the Student's own Note when the body is empty", () => {
    saveNote(db, studentId, lessonA, "Mine", NOW);
    saveNote(db, otherStudentId, lessonA, "Theirs", NOW);

    saveNote(db, studentId, lessonA, "   ", LATER);

    expect(getNote(db, studentId, lessonA)).toBeUndefined();
    expect(getNote(db, otherStudentId, lessonA)?.body).toBe("Theirs");
  });

  it("has the database refuse a second Note on the same Lesson", () => {
    const row = { userId: studentId, lessonId: lessonA, body: "Hi" };
    db.insert(schema.notes).values(row).run();

    expect(() => db.insert(schema.notes).values(row).run()).toThrow(/UNIQUE/);
  });
});

describe("the Saved lists", () => {
  it("lists only the Student's own Bookmarks, newest first", () => {
    toggleBookmark(db, studentId, lessonA, NOW);
    toggleBookmark(db, studentId, lessonB, LATER);
    toggleBookmark(db, otherStudentId, lessonA, LATEST);

    const rows = listBookmarks(db, studentId);

    expect(rows.map((row) => row.lessonTitle)).toEqual([
      "Lesson B",
      "Lesson A",
    ]);
    expect(rows[0]).toMatchObject({
      lessonId: lessonB,
      courseTitle: "Test Course",
      courseSlug: "test-course",
    });
  });

  it("lists only the Student's own Notes, last edited first", () => {
    saveNote(db, studentId, lessonA, "A", NOW);
    saveNote(db, studentId, lessonB, "B", LATER);
    saveNote(db, studentId, lessonA, "A again", LATEST);
    saveNote(db, otherStudentId, lessonA, "Private", LATEST);

    const rows = listNotes(db, studentId);

    expect(rows.map((row) => row.body)).toEqual(["A again", "B"]);
    expect(rows[0]).toMatchObject({
      lessonId: lessonA,
      lessonTitle: "Lesson A",
      courseTitle: "Test Course",
      courseSlug: "test-course",
      updatedAt: LATEST.toISOString(),
    });
  });
});

describe("approving a Refund Request", () => {
  it("keeps the Student's Bookmarks and Notes", async () => {
    const notifications = fakeNotifications();
    const admin = db
      .insert(schema.users)
      .values({
        name: "Pat Admin",
        email: "pat@example.com",
        role: UserRole.Admin,
      })
      .returning()
      .get();
    const purchase = db
      .insert(schema.purchases)
      .values({
        userId: studentId,
        courseId: base.course.id,
        amountPaid: 7900,
        createdAt: NOW.toISOString(),
      })
      .returning()
      .get();
    db.insert(schema.enrollments)
      .values({ userId: studentId, courseId: base.course.id })
      .run();
    toggleBookmark(db, studentId, lessonA, NOW);
    saveNote(db, studentId, lessonA, "Still here", NOW);

    const raised = await raiseRefundRequest(
      db,
      purchase.id,
      studentId,
      "It was not what I expected.",
      NOW,
      notifications
    );
    if (!raised.ok) throw new Error(raised.error);
    const approved = await approveRefundRequest(
      db,
      raised.refundRequestId,
      admin.id,
      null,
      NOW,
      notifications
    );

    expect(approved.ok).toBe(true);
    expect(isBookmarked(db, studentId, lessonA)).toBe(true);
    expect(getNote(db, studentId, lessonA)?.body).toBe("Still here");
  });
});
