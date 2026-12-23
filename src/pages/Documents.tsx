import { useMemo, useState } from "react";

import { Link } from "react-router-dom";

import {
  db,
  type Document,
  type DocumentType,
  type Product,
} from "../db/database";

import {
  useDocuments,
  useProducts,
} from "../db/hooks";

import { openFile } from "../utils/files";

type FilterType =
  | "all"
  | DocumentType;

/*
 * Outside the component, so it isn't recreated
 * on every render and useMemo can rely on it.
 */
function getProductName(
  products: Product[] | undefined,
  productId?: number
) {
  if (productId === undefined) {
    return "Unassigned";
  }

  const product = products?.find(
    (item) => item.id === productId
  );

  return product?.name ?? "Product not found";
}

function Documents() {
  const documents = useDocuments();
  const products = useProducts();

  const [searchTerm, setSearchTerm] =
    useState("");

  const [filterType, setFilterType] =
    useState<FilterType>("all");

  const [assigningDocumentId, setAssigningDocumentId] =
    useState<number | null>(null);

  const filteredDocuments = useMemo(() => {
    if (!documents) {
      return [];
    }

    const normalizedSearch =
      searchTerm.trim().toLowerCase();

    return documents.filter((document) => {
      const matchesType =
        filterType === "all" ||
        document.type === filterType;

      if (!matchesType) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const productName =
        getProductName(
          products,
          document.productId
        ).toLowerCase();

      return (
        document.name
          .toLowerCase()
          .includes(normalizedSearch) ||
        productName.includes(
          normalizedSearch
        )
      );
    });
  }, [
    documents,
    products,
    searchTerm,
    filterType,
  ]);

  const handleDeleteDocument =
    async (
      documentId: number
    ) => {
      const confirmed =
        window.confirm(
          "Are you sure you want to delete this document?"
        );

      if (!confirmed) {
        return;
      }

      await db.documents.delete(
        documentId
      );
    };

  /*
   * A claim belongs to one product. A document
   * that leaves that product must leave the
   * claim too, so the user is asked first.
   */
  const confirmLeavingClaim = (
    document: Document
  ) =>
    document.claimId === undefined ||
    window.confirm(
      `"${document.name}" is attached to a claim. Continuing will remove it from that claim. The file itself is kept.`
    );

  const handleAssignDocument =
    async (
      document: Document,
      productId: number
    ) => {
      const isSameProduct =
        document.productId === productId;

      if (
        !isSameProduct &&
        !confirmLeavingClaim(document)
      ) {
        setAssigningDocumentId(null);
        return;
      }

      await db.documents.update(
        document.id!,
        {
          productId,
          claimId: isSameProduct
            ? document.claimId
            : undefined,
        }
      );

      setAssigningDocumentId(
        null
      );
    };

  const handleUnassignDocument =
    async (
      document: Document
    ) => {
      if (!confirmLeavingClaim(document)) {
        return;
      }

      await db.documents.update(
        document.id!,
        {
          productId: undefined,
          claimId: undefined,
        }
      );

      setAssigningDocumentId(
        null
      );
    };

  return (
    <section className="page-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            Documents
          </p>

          <h3>
            Your documents
          </h3>
        </div>
      </div>

      {/* Search and filter */}

      <div className="document-toolbar">
        <div className="document-search">
          <label htmlFor="document-search">
            Search
          </label>

          <input
            id="document-search"
            type="search"
            placeholder="Search documents or products"
            value={searchTerm}
            onChange={(event) =>
              setSearchTerm(
                event.target.value
              )
            }
          />
        </div>

        <div className="document-filter">
          <label htmlFor="document-filter">
            Type
          </label>

          <select
            id="document-filter"
            value={filterType}
            onChange={(event) =>
              setFilterType(
                event.target
                  .value as FilterType
              )
            }
          >
            <option value="all">
              All documents
            </option>

            <option value="receipt">
              Receipts
            </option>

            <option value="warranty">
              Warranties
            </option>

            <option value="manual">
              Manuals
            </option>

            <option value="service">
              Service
            </option>

            <option value="other">
              Other
            </option>
          </select>
        </div>
      </div>

      {/* Documents */}

      {!documents ? (
        <div className="empty-state">
          <h4>
            Loading documents
          </h4>

          <p>
            Your local documents are
            being loaded.
          </p>
        </div>
      ) : filteredDocuments.length ===
        0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            +
          </div>

          <h4>
            {documents.length === 0
              ? "No documents yet"
              : "No matching documents"}
          </h4>

          <p>
            {documents.length === 0
              ? "Upload a receipt, warranty card, manual, or service document from a product."
              : "Try changing your search or document type filter."}
          </p>
        </div>
      ) : (
        <div className="document-list">
          {filteredDocuments.map(
            (document) => {
              const isUnassigned =
                document.productId ===
                undefined;

              const productName =
                getProductName(
                  products,
                  document.productId
                );

              return (
                <article
                  className="document-card"
                  key={document.id}
                >
                  <div className="document-information">
                    <p className="product-brand">
                      {document.type}
                    </p>

                    <h4>
                      {document.name}
                    </h4>

                    <p className="document-meta">
                      {isUnassigned
                        ? "Unassigned"
                        : productName}
                    </p>

                    <p className="document-meta">
                      {(
                        document.size /
                        1024
                      ).toFixed(1)}{" "}
                      KB
                    </p>
                  </div>

                  <div className="document-actions">
                    {!isUnassigned &&
                    document.productId !==
                      undefined ? (
                      <Link
                        to={`/products/${document.productId}`}
                        className="secondary-button link-button"
                      >
                        Product
                      </Link>
                    ) : null}

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        openFile(
                          document.file
                        )
                      }
                    >
                      Open
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        setAssigningDocumentId(
                          assigningDocumentId ===
                            document.id
                            ? null
                            : document.id ??
                              null
                        )
                      }
                    >
                      {isUnassigned
                        ? "Assign"
                        : "Move"}
                    </button>

                    {!isUnassigned && (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() =>
                          handleUnassignDocument(
                            document
                          )
                        }
                      >
                        Unassign
                      </button>
                    )}

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() =>
                        handleDeleteDocument(
                          document.id!
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>

                  {/* Assignment controls */}

                  {assigningDocumentId ===
                    document.id && (
                    <div className="document-assignment">
                      <label
                        htmlFor={`assign-${document.id}`}
                      >
                        {isUnassigned
                          ? "Assign to product"
                          : "Move to product"}
                      </label>

                      <select
                        id={`assign-${document.id}`}
                        defaultValue=""
                        onChange={(event) => {
                          const value =
                            Number(
                              event.target
                                .value
                            );

                          if (
                            !Number.isInteger(
                              value
                            )
                          ) {
                            return;
                          }

                          handleAssignDocument(
                            document,
                            value
                          );
                        }}
                      >
                        <option value="">
                          Select a product
                        </option>

                        {products?.map(
                          (product) => (
                            <option
                              key={
                                product.id
                              }
                              value={
                                product.id
                              }
                            >
                              {product.name}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  )}
                </article>
              );
            }
          )}
        </div>
      )}
    </section>
  );
}

export default Documents;