import { useState } from "react";
import { Link } from "react-router-dom";
import type {
  ChangeEvent,
  FormEvent,
} from "react";

import {
  db,
  type Claim,
  type ClaimStatus,
} from "../db/database";

import {
  useClaims,
  useProducts,
  useWarranties,
} from "../db/hooks";

import { formatDate } from "../utils/date";
import { capitalize } from "../utils/text";
import {
  getWarrantyStatus,
  WARRANTY_STATUS_LABELS,
} from "../utils/warranty";

import { deleteClaims } from "../db/claims";

import Modal from "../components/Modal";
import ClaimDocuments from "../components/ClaimDocuments";

const STATUS_LABELS: Record<
  ClaimStatus,
  string
> = {
  draft: "Draft",
  submitted: "Submitted",
  resolved: "Resolved",
  rejected: "Rejected",
};

/* A draft has no date yet. Other claims may simply lack one. */
function getSubmittedText(claim: Claim) {
  if (claim.submissionDate) {
    return formatDate(claim.submissionDate);
  }

  return claim.status === "draft"
    ? "Not yet"
    : "No date added";
}

function Claims() {
  const claims = useClaims();
  const products = useProducts();
  const warranties = useWarranties();

  const [isModalOpen, setIsModalOpen] =
    useState(false);

  const [
    editingClaim,
    setEditingClaim,
  ] = useState<Claim | null>(null);

  const [productId, setProductId] =
    useState("");

  const [warrantyId, setWarrantyId] =
    useState("");

  const [title, setTitle] =
    useState("");

  const [status, setStatus] =
    useState<ClaimStatus>("draft");

  const [
    submissionDate,
    setSubmissionDate,
  ] = useState("");

  const [notes, setNotes] =
    useState("");

  const resetForm = () => {
    setProductId("");
    setWarrantyId("");
    setTitle("");
    setStatus("draft");
    setSubmissionDate("");
    setNotes("");
    setEditingClaim(null);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const openCreateClaimModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditClaimModal = (
    claim: Claim
  ) => {
    setEditingClaim(claim);

    setProductId(
      String(claim.productId)
    );

    setWarrantyId(
      String(claim.warrantyId)
    );

    setTitle(claim.title ?? "");

    setStatus(claim.status);

    setSubmissionDate(
      claim.submissionDate ?? ""
    );

    setNotes(claim.notes);

    setIsModalOpen(true);
  };

  const selectedProductId =
    Number(productId);

  const availableWarranties =
    warranties?.filter(
      (warranty) =>
        warranty.productId ===
        selectedProductId
    ) ?? [];

  const selectedProduct =
    products?.find(
      (product) =>
        product.id ===
        selectedProductId
    );

  const hasNoWarranty =
    Boolean(
      productId &&
        availableWarranties.length ===
          0
    );

  const handleProductChange = (
    event: ChangeEvent<HTMLSelectElement>
  ) => {
    const nextProductId =
      event.target.value;

    setProductId(nextProductId);
    setWarrantyId("");
  };

  const handleSaveClaim = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const selectedProduct =
      Number(productId);

    const selectedWarranty =
      Number(warrantyId);

    const trimmedTitle =
      title.trim();

    if (
      !selectedProduct ||
      !selectedWarranty ||
      !trimmedTitle
    ) {
      return;
    }

    if (
      availableWarranties.length === 0
    ) {
      return;
    }

    const now =
      new Date().toISOString();

    const claimData = {
      productId: selectedProduct,
      warrantyId: selectedWarranty,
      title: trimmedTitle,
      status,
      submissionDate:
        submissionDate || undefined,
      notes: notes.trim(),
      updatedAt: now,
    };

    if (editingClaim?.id) {
      const claimId = editingClaim.id;

      /*
       * The claim's documents follow it if the
       * product was changed. A transaction means
       * both updates succeed or neither does.
       */
      await db.transaction(
        "rw",
        db.claims,
        db.documents,
        async () => {
          await db.claims.update(
            claimId,
            claimData
          );

          await db.documents
            .where("claimId")
            .equals(claimId)
            .modify({
              productId: selectedProduct,
            });
        }
      );
    } else {
      await db.claims.add({
        ...claimData,
        createdAt: now,
      });
    }

    closeModal();
  };

  const handleDeleteClaim =
    async (claim: Claim) => {
      const claimId = claim.id;

      if (!claimId) {
        return;
      }

      const productName =
        products?.find(
          (product) =>
            product.id ===
            claim.productId
        )?.name ??
        "this product";

      const confirmed =
        window.confirm(
          `Delete the claim for "${productName}"? Its documents will be kept on the product. This cannot be undone.`
        );

      if (!confirmed) {
        return;
      }

      try {
        await deleteClaims([claimId]);
      } catch (error) {
        console.error(
          "Failed to delete claim:",
          error
        );

        window.alert(
          "The claim could not be deleted. Please try again."
        );
      }
    };

  const getProductName = (
    id: number
  ) => {
    return (
      products?.find(
        (product) =>
          product.id === id
      )?.name ??
      "Unknown product"
    );
  };

  const getWarranty = (
    id: number
  ) => {
    return warranties?.find(
      (warranty) =>
        warranty.id === id
    );
  };

  return (
    <section className="page-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            Claims
          </p>

          <h3>
            Warranty claims
          </h3>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="primary-button"
            onClick={
              openCreateClaimModal
            }
          >
            Start a Claim
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card green-card">
          <p>Total claims</p>

          <strong>
            {claims?.length ?? 0}
          </strong>

          <span>
            All claim records
          </span>
        </div>

        <div className="stat-card olive-card">
          <p>Drafts</p>

          <strong>
            {claims?.filter(
              (claim) =>
                claim.status ===
                "draft"
            ).length ?? 0}
          </strong>

          <span>
            Not submitted yet
          </span>
        </div>

        <div className="stat-card light-card">
          <p>Submitted</p>

          <strong>
            {claims?.filter(
              (claim) =>
                claim.status ===
                "submitted"
            ).length ?? 0}
          </strong>

          <span>
            Awaiting resolution
          </span>
        </div>

        <div className="stat-card dark-card">
          <p>Resolved</p>

          <strong>
            {claims?.filter(
              (claim) =>
                claim.status ===
                "resolved"
            ).length ?? 0}
          </strong>

          <span>
            Successfully completed
          </span>
        </div>
      </div>

      {!claims ? null : claims.length ===
        0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            +
          </div>

          <h4>
            No claims yet
          </h4>

          <p>
            Start a claim when a
            product needs warranty
            service or replacement.
          </p>

          <div className="page-actions">
            <button
              type="button"
              className="primary-button"
              onClick={
                openCreateClaimModal
              }
            >
              Start your first claim
            </button>
          </div>
        </div>
      ) : (
        <div className="product-list">
          {claims.map((claim) => {
            const warranty =
              getWarranty(
                claim.warrantyId
              );

            const warrantyStatus = warranty
              ? WARRANTY_STATUS_LABELS[
                  getWarrantyStatus(
                    warranty.endDate
                  )
                ]
              : "Not available";

            return (
              <article
                className="claim-card"
                key={claim.id}
              >
                <div className="claim-card-main">
                  <div className="claim-information">
                    <p className="claim-label">
                      {
                        STATUS_LABELS[
                          claim.status
                        ]
                      }
                    </p>

                    <h4>
                      {claim.title?.trim() ||
                        "Untitled claim"}
                    </h4>

                    <p>
                      {getProductName(
                        claim.productId
                      )}
                    </p>

                    <p>
                      {warranty
                        ? `${warranty.provider} · ${capitalize(warranty.type)}`
                        : "Warranty deleted"}
                    </p>
                  </div>

                  <dl className="claim-facts">
                    <div>
                      <dt>Warranty</dt>

                      <dd>
                        {warrantyStatus}
                      </dd>
                    </div>

                    <div>
                      <dt>Submitted on</dt>

                      <dd>
                        {getSubmittedText(claim)}
                      </dd>
                    </div>
                  </dl>

                  <div className="product-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        openEditClaimModal(
                          claim
                        )
                      }
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() =>
                        handleDeleteClaim(
                          claim
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {claim.notes && (
                  <p className="claim-notes">
                    {claim.notes}
                  </p>
                )}

                <ClaimDocuments
                  claimId={claim.id!}
                  productId={
                    claim.productId
                  }
                />
              </article>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <Modal
          eyebrow={
            editingClaim
              ? "Edit claim"
              : "New claim"
          }
          title={
            editingClaim
              ? "Edit warranty claim"
              : "Start a warranty claim"
          }
          onClose={closeModal}
        >
          <form
            onSubmit={
              handleSaveClaim
            }
          >
            <div className="form-group">
              <label htmlFor="claim-title">
                Issue / claim title
              </label>

              <input
                id="claim-title"
                type="text"
                value={title}
                onChange={(event) =>
                  setTitle(
                    event.target.value
                  )
                }
                placeholder="e.g. Laptop display stopped working"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="claim-product">
                Product
              </label>

              <select
                id="claim-product"
                value={productId}
                onChange={
                  handleProductChange
                }
                required
              >
                <option value="">
                  Select a product
                </option>

                {products?.map(
                  (product) => (
                    <option
                      key={product.id}
                      value={product.id}
                    >
                      {product.name}
                    </option>
                  )
                )}
              </select>
            </div>

            {hasNoWarranty && (
              <div className="no-warranty">
                <strong>
                  This product has no
                  warranty
                </strong>

                <p>
                  Add a warranty to
                  this product before
                  starting a claim.
                </p>

                <div
                  className="page-actions"
                >
                  <Link
                    to="/products"
                    className="secondary-button link-button"
                  >
                    Go to Products
                  </Link>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="claim-warranty">
                Warranty
              </label>

              <select
                id="claim-warranty"
                value={warrantyId}
                onChange={(event) =>
                  setWarrantyId(
                    event.target.value
                  )
                }
                disabled={
                  !selectedProductId ||
                  hasNoWarranty
                }
                required
              >
                <option value="">
                  {!selectedProductId
                    ? "Select a product first"
                    : availableWarranties.length ===
                        0
                      ? "No warranties found"
                      : "Select a warranty"}
                </option>

                {availableWarranties.map(
                  (warranty) => (
                    <option
                      key={warranty.id}
                      value={warranty.id}
                    >
                      {
                        warranty.provider
                      }{" "}
                      ·{" "}
                      {capitalize(
                        warranty.type
                      )}
                    </option>
                  )
                )}
              </select>
            </div>

            {selectedProduct && (
              <div className="form-group">
                <label>
                  Product selected
                </label>

                <span className="product-model">
                  {selectedProduct.name}
                </span>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="claim-status">
                Status
              </label>

              <select
                id="claim-status"
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target
                      .value as ClaimStatus
                  )
                }
              >
                <option value="draft">
                  Draft
                </option>

                <option value="submitted">
                  Submitted
                </option>

                <option value="resolved">
                  Resolved
                </option>

                <option value="rejected">
                  Rejected
                </option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="claim-date">
                Submission date
              </label>

              <input
                id="claim-date"
                type="date"
                value={
                  submissionDate
                }
                onChange={(event) =>
                  setSubmissionDate(
                    event.target
                      .value
                  )
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="claim-notes">
                Notes
              </label>

              <textarea
                id="claim-notes"
                value={notes}
                onChange={(event) =>
                  setNotes(
                    event.target.value
                  )
                }
                placeholder="Describe the issue or claim details"
                rows={4}
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeModal}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={
                  !productId ||
                  !warrantyId ||
                  !title.trim() ||
                  hasNoWarranty
                }
              >
                {editingClaim
                  ? "Save Changes"
                  : "Create Claim"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

export default Claims;