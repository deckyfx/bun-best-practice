/**
 * Simple async error handler
 *
 * @example
 * ```typescript
 * const [error, data] = await catchError(fetchUser());
 * if (error) {
 *   console.error("Failed to fetch user:", error);
 *   return;
 * }
 * // Use data safely here
 * console.log(data.name);
 * ```
 */
export function catchError<T>(
  promise: Promise<T>,
): Promise<[undefined, T] | [Error]> {
  return promise
    .then((data) => [undefined, data] as [undefined, T])
    .catch((error) => [error]);
}

/**
 * Type-safe async error handler with expected error types
 *
 * @param promise - The promise to handle
 * @param errorToCatch - Array of expected error constructors (optional)
 * @returns Promise resolving to [undefined, data] on success or [error] on failure
 *
 * @throws Re-throws unexpected errors (fail-fast for programming bugs)
 *
 * @example
 * ```typescript
 * const [error, user] = await catchErrorTyped(
 *   fetchUser(id),
 *   [ValidationError, NetworkError]
 * );
 *
 * if (error) {
 *   if (error instanceof ValidationError) {
 *     return Response.json({ error: "Invalid user ID" }, { status: 400 });
 *   } else if (error instanceof NetworkError) {
 *     return Response.json({ error: "Service unavailable" }, { status: 503 });
 *   }
 * }
 *
 * // Use user safely here
 * console.log(user.name);
 * ```
 */
export function catchErrorTyped<T, E extends new (message?: string) => Error>(
  promise: Promise<T>,
  errorToCatch?: E[],
): Promise<[undefined, T] | [InstanceType<E>]> {
  return promise
    .then((data) => [undefined, data] as [undefined, T])
    .catch((error) => {
      if (errorToCatch === undefined) {
        return [error];
      }
      if (errorToCatch.some((e) => error instanceof e)) {
        return [error];
      }
      throw error; // Re-throw unexpected errors
    });
}

/**
 * Simple sync error handler
 *
 * @example
 * ```typescript
 * const [error, result] = catchErrorSync(() => JSON.parse(jsonString));
 * if (error) {
 *   console.error("Failed to parse JSON:", error);
 *   return;
 * }
 * // Use result safely here
 * console.log(result);
 * ```
 */
export function catchErrorSync<T>(fn: () => T): [undefined, T] | [Error] {
  try {
    const data = fn();
    return [undefined, data];
  } catch (error) {
    return [error instanceof Error ? error : new Error(String(error))];
  }
}

/**
 * Type-safe sync error handler
 *
 * @param fn - The function to execute
 * @param errorToCatch - Array of expected error constructors (optional)
 * @returns [undefined, data] on success or [error] on failure
 *
 * @throws Re-throws unexpected errors (fail-fast for programming bugs)
 *
 * @example
 * ```typescript
 * const [error, data] = catchErrorTypedSync(
 *   () => parseConfig(configString),
 *   [ValidationError, ParseError]
 * );
 *
 * if (error) {
 *   if (error instanceof ValidationError) {
 *     console.error("Invalid configuration:", error.message);
 *   } else if (error instanceof ParseError) {
 *     console.error("Failed to parse:", error.message);
 *   }
 *   return;
 * }
 *
 * // Use data safely here
 * ```
 */
export function catchErrorTypedSync<
  T,
  E extends new (message?: string) => Error,
>(fn: () => T, errorToCatch?: E[]): [undefined, T] | [InstanceType<E>] {
  try {
    const data = fn();
    return [undefined, data];
  } catch (error) {
    if (errorToCatch === undefined) {
      return [error instanceof Error ? error : new Error(String(error))] as [
        InstanceType<E>,
      ];
    }
    if (errorToCatch.some((e) => error instanceof e)) {
      return [error as InstanceType<E>];
    }
    throw error; // Re-throw unexpected errors
  }
}
