import { QueryFailedError } from "typeorm";

export function isMysqlDuplicateEntry(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const driverError: unknown = error.driverError;
  if (
    typeof driverError !== "object" ||
    driverError === null ||
    !("code" in driverError)
  ) {
    return false;
  }

  return driverError.code === "ER_DUP_ENTRY";
}
