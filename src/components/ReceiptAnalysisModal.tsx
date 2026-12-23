import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";

import {
  db,
} from "../db/database";

import {
  validateFile,
  formatFileSize,
} from "../utils/files";

import { sendReceipt } from "../utils/api";
import { formatPrice } from "../utils/price";

type ExtractedProduct = {
  name: string;
  brand: string;
  model: string;
  purchaseDate: string;
  purchasePrice: number;
  currency: string;
  seller: string;
  dateEvidence: string;
};

type ExtractedWarranty = {
  found: boolean;
  provider: string;
  type:
    | "manufacturer"
    | "seller"
    | "extended"
    | "other";
  durationMonths: number;
  startDate: string;
};

type Props = {
  onClose: () => void;

  onComplete: (
    file: File,
    product: ExtractedProduct,
    warranty: ExtractedWarranty
  ) => Promise<void>;
};

function ReceiptAnalysisModal({
  onClose,
  onComplete,
}: Props) {
  const [file, setFile] =
    useState<File | null>(null);

  const [error, setError] =
    useState("");

  const [isAnalyzing, setIsAnalyzing] =
    useState(false);

  const [isSlow, setIsSlow] =
    useState(false);

  const [isSavingLocally, setIsSavingLocally] =
    useState(false);

  const [isImporting, setIsImporting] =
    useState(false);

  const [isComplete, setIsComplete] =
    useState(false);

  const [isEditing, setIsEditing] =
    useState(false);

  const [product, setProduct] =
    useState<ExtractedProduct | null>(null);

  const [warranty, setWarranty] =
    useState<ExtractedWarranty | null>(null);

  const [isManualWarranty, setIsManualWarranty] =
    useState(false);

  const [manualWarrantyError, setManualWarrantyError] =
    useState("");

  /*
   * Free hosting puts the server to sleep when
   * nobody uses it. After five seconds, explain
   * the wait instead of looking stuck.
   */
  useEffect(() => {
    if (!isAnalyzing) {
      return;
    }

    const timer = setTimeout(
      () => setIsSlow(true),
      5000
    );

    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isAnalyzing]);

  const handleFileChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile =
      event.target.files?.[0] ?? null;

    setError("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const validationError =
      validateFile(selectedFile);

    if (validationError) {
      setFile(null);
      setError(validationError);
      return;
    }

    setFile(selectedFile);
  };

  const saveWithoutAI = async () => {
    if (!file) {
      return;
    }

    setError("");
    setIsSavingLocally(true);

    try {
      await db.documents.add({
        name: file.name,
        type: "receipt",
        mimeType: file.type,
        size: file.size,
        file,
        createdAt:
          new Date().toISOString(),
      });

      onClose();
    } catch {
      setError(
        "The receipt could not be saved locally. Please try again."
      );
    } finally {
      setIsSavingLocally(false);
    }
  };

  const analyzeReceipt = async () => {
    if (!file) {
      return;
    }

    setError("");
    setIsAnalyzing(true);

    try {
      const data = await sendReceipt(file);

      const result = data as {
        product?: ExtractedProduct;
        warranty?: ExtractedWarranty;
      };

      if (
        !result.product ||
        !result.warranty
      ) {
        throw new Error(
          "The AI response was incomplete."
        );
      }

      setProduct(result.product);
      setWarranty(result.warranty);
      setIsManualWarranty(false);
      setManualWarrantyError("");

      setIsComplete(true);
      setIsEditing(false);
    } catch (error) {
      if (
        error instanceof Error
      ) {
        setError(error.message);
      } else {
        setError(
          "Something went wrong while analyzing the receipt."
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateProductField = (
    field: keyof ExtractedProduct,
    value: string
  ) => {
    setProduct((current) => {
      if (!current) {
        return current;
      }

      if (
        field === "purchasePrice"
      ) {
        return {
          ...current,
          purchasePrice:
            Number(value) || 0,
        };
      }

      return {
        ...current,
        [field]: value,
      };
    });
  };

  const updateWarrantyField = (
    field: keyof ExtractedWarranty,
    value: string
  ) => {
    setManualWarrantyError("");

    setWarranty((current) => {
      if (!current) {
        return current;
      }

      if (
        field === "durationMonths"
      ) {
        return {
          ...current,
          durationMonths:
            Number(value) || 0,
        };
      }

      if (field === "found") {
        return {
          ...current,
          found: value === "true",
        };
      }

      if (field === "type") {
        return {
          ...current,
          type:
            value as ExtractedWarranty["type"],
        };
      }

      return {
        ...current,
        [field]: value,
      };
    });
  };

  const addManualWarranty = () => {
    setIsManualWarranty(true);
    setManualWarrantyError("");
    setIsEditing(true);

    setWarranty((current) => ({
      found: true,
      provider: current?.provider ?? "",
      type: current?.type ?? "manufacturer",
      durationMonths:
        current?.durationMonths ?? 0,
      startDate:
        current?.startDate ||
        product?.purchaseDate ||
        "",
    }));
  };

  const handleSave = async () => {
    if (
      !file ||
      !product ||
      !warranty
    ) {
      return;
    }

    if (
      warranty.found &&
      (!warranty.provider.trim() ||
        !warranty.startDate ||
        warranty.durationMonths <= 0)
    ) {
      setManualWarrantyError(
        "Enter the warranty provider, start date, and a duration greater than 0 months."
      );
      setIsEditing(true);
      return;
    }

    setError("");
    setIsImporting(true);

    try {
      await onComplete(
        file,
        product,
        warranty
      );
    } catch (error) {
      console.error(
        "Failed to save import:",
        error
      );

      setError(
        "The product could not be saved. Please try again."
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleAnalyzeAgain = () => {
    setIsComplete(false);
    setIsEditing(false);
    setProduct(null);
    setWarranty(null);
    setIsManualWarranty(false);
    setManualWarrantyError("");
    setError("");
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
    >
      <div
        className="modal receipt-modal"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        {!isComplete ? (
          <>
            <div className="modal-header">
              <div>
                <p className="eyebrow">
                  Smart Import
                </p>

                <h3>
                  Import a receipt
                </h3>
              </div>

              <button
                className="close-button"
                onClick={onClose}
                type="button"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <p className="modal-description">
              Upload a receipt to keep it in
              Warranty Tracker. You can
              choose whether to analyze it
              with AI.
            </p>

            <div className="form-group">
              <label htmlFor="receipt-file">
                Receipt
              </label>

              <input
                id="receipt-file"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={
                  handleFileChange
                }
              />
            </div>

            {error && (
              <div className="file-error">
                {error}
              </div>
            )}

            {isSlow && (
              <p
                className="modal-description"
                role="status"
              >
                The receipt reader may be
                waking up. The first request
                can take about a minute.
              </p>
            )}

            {file && (
              <div className="selected-file">
                <span>
                  Selected receipt
                </span>

                <strong>
                  {file.name}
                </strong>

                <small>
                  {formatFileSize(
                    file.size
                  )}
                </small>
              </div>
            )}

            <div className="privacy-notice">
              <strong>
                Your choice
              </strong>

              <p>
                Save without AI to keep the
                receipt entirely on this
                device. Analyzing with AI
                sends the receipt to the
                configured AI service.
              </p>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={
                  saveWithoutAI
                }
                disabled={
                  !file ||
                  isSavingLocally ||
                  isAnalyzing
                }
              >
                {isSavingLocally
                  ? "Saving..."
                  : "Save Without AI"}
              </button>

              <button
                type="button"
                className="primary-button"
                disabled={
                  !file ||
                  isSavingLocally ||
                  isAnalyzing
                }
                onClick={
                  analyzeReceipt
                }
              >
                {isAnalyzing
                  ? "Analyzing..."
                  : "Analyze with AI"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="modal-header">
              <div>
                <p className="eyebrow">
                  Review
                </p>

                <h3>
                  We found this
                  information
                </h3>
              </div>

              <button
                className="close-button"
                onClick={onClose}
                type="button"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="review-actions">
              <p className="review-hint">
                {isEditing
                  ? "Edit anything that looks incorrect before saving."
                  : "Review the extracted information before saving."}
              </p>

              <button
                type="button"
                className={
                  isEditing
                    ? "secondary-button"
                    : "primary-button"
                }
                onClick={() =>
                  setIsEditing(
                    (current) => !current
                  )
                }
              >
                {isEditing
                  ? "Done Editing"
                  : "Edit Information"}
              </button>
            </div>

            <div className="extraction-section">
              <div className="extraction-heading">
                <h4>Product</h4>

                <span>
                  Extracted from receipt
                </span>
              </div>

              <div className="extraction-grid">
                <div className="extraction-field">
                  <span>
                    Product name
                  </span>

                  {isEditing ? (
                    <input
                      className="extraction-input"
                      type="text"
                      value={
                        product?.name ??
                        ""
                      }
                      onChange={(event) =>
                        updateProductField(
                          "name",
                          event.target
                            .value
                        )
                      }
                    />
                  ) : (
                    <strong>
                      {product?.name}
                    </strong>
                  )}
                </div>

                <div className="extraction-field">
                  <span>Brand</span>

                  {isEditing ? (
                    <input
                      className="extraction-input"
                      type="text"
                      value={
                        product?.brand ??
                        ""
                      }
                      onChange={(event) =>
                        updateProductField(
                          "brand",
                          event.target
                            .value
                        )
                      }
                    />
                  ) : (
                    <strong>
                      {product?.brand ||
                        "Not found"}
                    </strong>
                  )}
                </div>

                <div className="extraction-field">
                  <span>Model</span>

                  {isEditing ? (
                    <input
                      className="extraction-input"
                      type="text"
                      value={
                        product?.model ??
                        ""
                      }
                      onChange={(event) =>
                        updateProductField(
                          "model",
                          event.target
                            .value
                        )
                      }
                    />
                  ) : (
                    <strong>
                      {product?.model ||
                        "Not found"}
                    </strong>
                  )}
                </div>

                <div className="extraction-field">
                  <span>
                    Purchase date
                  </span>

                  {isEditing ? (
                    <input
                      className="extraction-input"
                      type="date"
                      value={
                        product?.purchaseDate ??
                        ""
                      }
                      onChange={(event) =>
                        updateProductField(
                          "purchaseDate",
                          event.target
                            .value
                        )
                      }
                    />
                  ) : (
                    <strong>
                      {product?.purchaseDate ||
                        "Not found"}
                    </strong>
                  )}
                </div>

                <div className="extraction-field">
                  <span>
                    Purchase price
                  </span>

                  {isEditing ? (
                    <input
                      className="extraction-input"
                      type="number"
                      min="0"
                      value={
                        product?.purchasePrice ??
                        0
                      }
                      onChange={(event) =>
                        updateProductField(
                          "purchasePrice",
                          event.target
                            .value
                        )
                      }
                    />
                  ) : (
                    <strong>
                      {product?.purchasePrice
                        ? formatPrice(
                            product.purchasePrice,
                            product.currency
                          )
                        : "Not found"}
                    </strong>
                  )}
                </div>

                <div className="extraction-field">
                  <span>
                    Seller
                  </span>

                  {isEditing ? (
                    <input
                      className="extraction-input"
                      type="text"
                      value={
                        product?.seller ??
                        ""
                      }
                      onChange={(event) =>
                        updateProductField(
                          "seller",
                          event.target
                            .value
                        )
                      }
                    />
                  ) : (
                    <strong>
                      {product?.seller ||
                        "Not found"}
                    </strong>
                  )}
                </div>
              </div>
            </div>

            <div className="extraction-section">
              <div className="extraction-heading">
                <h4>Warranty</h4>

                <span>
                  Extracted information
                </span>
              </div>

              {warranty?.found ? (
                <>
                  <div className="extraction-grid">
                    <div className="extraction-field">
                      <span>
                        Provider
                      </span>

                      {isEditing ? (
                        <input
                          className="extraction-input"
                          type="text"
                          value={
                            warranty.provider
                          }
                          onChange={(event) =>
                            updateWarrantyField(
                              "provider",
                              event.target
                                .value
                            )
                          }
                        />
                      ) : (
                        <strong>
                          {
                            warranty.provider
                          }
                        </strong>
                      )}
                    </div>

                    <div className="extraction-field">
                      <span>
                        Type
                      </span>

                      {isEditing ? (
                        <select
                          className="extraction-input"
                          value={
                            warranty.type
                          }
                          onChange={(event) =>
                            updateWarrantyField(
                              "type",
                              event.target
                                .value
                            )
                          }
                        >
                          <option value="manufacturer">
                            Manufacturer
                          </option>

                          <option value="seller">
                            Seller
                          </option>

                          <option value="extended">
                            Extended
                          </option>

                          <option value="other">
                            Other
                          </option>
                        </select>
                      ) : (
                        <strong>
                          {warranty.type}
                        </strong>
                      )}
                    </div>

                    <div className="extraction-field">
                      <span>
                        Duration
                      </span>

                      {isEditing ? (
                        <input
                          className="extraction-input"
                          type="number"
                          min="0"
                          value={
                            warranty.durationMonths
                          }
                          onChange={(event) =>
                            updateWarrantyField(
                              "durationMonths",
                              event.target
                                .value
                            )
                          }
                        />
                      ) : (
                        <strong>
                          {
                            warranty.durationMonths
                          }{" "}
                          months
                        </strong>
                      )}
                    </div>

                    <div className="extraction-field">
                      <span>
                        Start date
                      </span>

                      {isEditing ? (
                        <input
                          className="extraction-input"
                          type="date"
                          value={
                            warranty.startDate
                          }
                          onChange={(event) =>
                            updateWarrantyField(
                              "startDate",
                              event.target
                                .value
                            )
                          }
                        />
                      ) : (
                        <strong>
                          {
                            warranty.startDate
                          }
                        </strong>
                      )}
                    </div>
                  </div>

                  <p className="review-hint">
                    {isManualWarranty
                      ? "Warranty details were added manually."
                      : "Warranty information was extracted from the receipt."}
                  </p>

                  {manualWarrantyError && (
                    <div className="file-error">
                      {manualWarrantyError}
                    </div>
                  )}
                </>
              ) : (
                <div className="no-warranty">
                  <strong>
                    No warranty
                    information found
                  </strong>

                  <p>
                    The receipt doesn't
                    contain reliable
                    warranty information.
                    You can add it now
                    without leaving this review.
                  </p>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={addManualWarranty}
                  >
                    Add warranty manually
                  </button>
                </div>
              )}
            </div>

            <div className="privacy-notice">
              <strong>
                Review before saving
              </strong>

              <p>
                AI-generated information
                can be incorrect. Review
                and edit the extracted
                information before adding
                it to your tracker.
              </p>
            </div>

            {error && (
              <div className="file-error import-error">
                {error}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={
                  handleAnalyzeAgain
                }
                disabled={isImporting}
              >
                Analyze Again
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={handleSave}
                disabled={isImporting}
              >
                {isImporting
                  ? "Saving..."
                  : "Add to Warranty Tracker"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ReceiptAnalysisModal;