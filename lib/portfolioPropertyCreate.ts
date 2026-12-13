export const PROPERTY_SAVE_FAILED_MESSAGE =
  "We couldn’t confirm whether the property was saved. Check your portfolio before trying again.";

export type PropertyInsertOutcome =
  | { status: "success" }
  | { status: "returned_error"; error: unknown; message: string | null }
  | { status: "thrown"; message: string | null };

export function describeUnknownError(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === "string") {
    const text = error.trim();
    return text.length > 0 ? text.slice(0, 200) : null;
  }
  if (typeof error === "object") {
    const candidate = (error as { message?: unknown }).message;
    if (typeof candidate === "string") {
      const text = candidate.trim();
      return text.length > 0 ? text.slice(0, 200) : null;
    }
  }
  return null;
}

function hasOwnKey(record: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function isConfirmedHttpStatus(status: unknown): boolean {
  return (
    typeof status === "number" &&
    Number.isFinite(status) &&
    status >= 200 &&
    status < 300
  );
}

export async function runPropertyInsert(
  insert: () => PromiseLike<unknown>
): Promise<PropertyInsertOutcome> {
  let result: unknown;

  try {
    result = await insert();
  } catch (error) {
    return { status: "thrown", message: describeUnknownError(error) };
  }

  if (typeof result !== "object" || result === null || Array.isArray(result)) {
    return { status: "thrown", message: null };
  }

  if (
    hasOwnKey(result, "status") &&
    (result as { status?: unknown }).status === 0
  ) {
    return { status: "thrown", message: null };
  }

  if (!hasOwnKey(result, "error")) {
    return { status: "thrown", message: null };
  }

  const error = (result as { error?: unknown }).error;

  if (error !== null) {
    if (!error) {
      return { status: "thrown", message: null };
    }
    return {
      status: "returned_error",
      error,
      message: describeUnknownError(error),
    };
  }

  if (hasOwnKey(result, "status") && !isConfirmedHttpStatus((result as { status?: unknown }).status)) {
    return { status: "thrown", message: null };
  }

  return { status: "success" };
}