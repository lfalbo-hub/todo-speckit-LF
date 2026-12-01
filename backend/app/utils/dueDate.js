const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validate an optional calendar due date in YYYY-MM-DD format.
 * Returns { provided: false } when undefined, or { provided: true, dueDate } / { provided: true, error }.
 */
export function parseAndValidateDueDate(rawValue) {
  if (rawValue === undefined) {
    return { provided: false };
  }

  if (rawValue === null || rawValue === "") {
    return { provided: true, dueDate: null };
  }

  if (typeof rawValue !== "string") {
    return {
      provided: true,
      error: "Due date must be a valid date in YYYY-MM-DD format.",
    };
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { provided: true, dueDate: null };
  }

  if (!DATE_ONLY_REGEX.test(trimmed)) {
    return {
      provided: true,
      error: "Due date must be a valid date in YYYY-MM-DD format.",
    };
  }

  const [year, month, day] = trimmed.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return {
      provided: true,
      error: "Due date must be a valid date in YYYY-MM-DD format.",
    };
  }

  return { provided: true, dueDate: trimmed };
}
