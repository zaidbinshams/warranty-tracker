import { db } from "./database";

/*
 * Deletes claims but keeps their documents on
 * the product. The transaction makes sure that
 * either everything happens or nothing does.
 */
export async function deleteClaims(
  claimIds: number[]
) {
  await db.transaction(
    "rw",
    db.claims,
    db.documents,
    async () => {
      await db.documents
        .where("claimId")
        .anyOf(claimIds)
        .modify((document) => {
          delete document.claimId;
        });

      await db.claims.bulkDelete(claimIds);
    }
  );
}
