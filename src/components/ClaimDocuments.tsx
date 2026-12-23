import { useState } from "react";

import {
  db,
  type Document,
} from "../db/database";

import { useClaimDocuments } from "../db/hooks";

import {
  formatFileSize,
  openFile,
} from "../utils/files";

import { capitalize } from "../utils/text";

import AddDocumentModal from "./AddDocumentModal";

type Props = {
  claimId: number;
  productId: number;
};

function ClaimDocuments({
  claimId,
  productId,
}: Props) {
  const documents =
    useClaimDocuments(claimId);

  const [isModalOpen, setIsModalOpen] =
    useState(false);

  const handleDelete = async (
    document: Document
  ) => {
    const confirmed = window.confirm(
      `Delete "${document.name}"? It will also be removed from the product. This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    try {
      await db.documents.delete(
        document.id!
      );
    } catch (error) {
      console.error(
        "Failed to delete document:",
        error
      );

      window.alert(
        "The document could not be deleted. Please try again."
      );
    }
  };

  return (
    <div className="claim-documents">
      <div className="claim-documents-heading">
        <h5>Documents</h5>

        <button
          type="button"
          className="primary-button"
          onClick={() =>
            setIsModalOpen(true)
          }
        >
          Add Document
        </button>
      </div>

      {documents?.length === 0 && (
        <p className="claim-documents-empty">
          No documents yet. Add photos,
          receipts or service reports that
          support this claim.
        </p>
      )}

      {documents && documents.length > 0 && (
        <ul className="claim-document-list">
          {documents.map((document) => (
            <li key={document.id}>
              <div className="claim-document-name">
                <strong>
                  {document.name}
                </strong>

                <span>
                  {capitalize(document.type)} ·{" "}
                  {formatFileSize(
                    document.size
                  )}
                </span>
              </div>

              <div className="document-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    openFile(document.file)
                  }
                >
                  Open
                </button>

                <button
                  type="button"
                  className="delete-button"
                  onClick={() =>
                    handleDelete(document)
                  }
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {isModalOpen && (
        <AddDocumentModal
          productId={productId}
          claimId={claimId}
          onClose={() =>
            setIsModalOpen(false)
          }
        />
      )}
    </div>
  );
}

export default ClaimDocuments;
