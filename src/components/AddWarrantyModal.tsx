import { useState } from "react";
import type {
  ChangeEvent,
  FormEvent,
} from "react";

import {
  db,
  type Warranty,
} from "../db/database";
import { addMonths } from "../utils/date";

const DURATIONS = [
  { months: 1, label: "1 month" },
  { months: 3, label: "3 months" },
  { months: 6, label: "6 months" },
  { months: 12, label: "1 year" },
  { months: 18, label: "18 months" },
  { months: 24, label: "2 years" },
  { months: 36, label: "3 years" },
  { months: 48, label: "4 years" },
  { months: 60, label: "5 years" },
];

/*
 * Imported receipts can have other lengths,
 * such as 7 months. That length is added so
 * the warranty can still be edited.
 */
function getDurationOptions(
  current?: number
) {
  if (
    !current ||
    DURATIONS.some(
      ({ months }) => months === current
    )
  ) {
    return DURATIONS;
  }

  return [
    ...DURATIONS,
    {
      months: current,
      label: `${current} months`,
    },
  ].sort((a, b) => a.months - b.months);
}

type Props = {
  productId: number;
  warranty?: Warranty;
  onClose: () => void;
};

function AddWarrantyModal({
  productId,
  warranty,
  onClose,
}: Props) {
  const isEditing = Boolean(warranty);

  const durationOptions = getDurationOptions(
    warranty?.durationMonths
  );

  /*
   * The dialog is created each time it opens,
   * so the starting values are read just once
   * and no effect is needed.
   */
  const [formData, setFormData] = useState({
    provider: warranty?.provider ?? "",
    type: warranty?.type ?? "manufacturer",
    startDate: warranty?.startDate ?? "",
    durationMonths: warranty
      ? String(warranty.durationMonths)
      : "",
    coverage: warranty?.coverage ?? "",
    exclusions: warranty?.exclusions ?? "",
  });

  const handleChange = (
    event: ChangeEvent<
      HTMLInputElement |
        HTMLSelectElement |
        HTMLTextAreaElement
    >
  ) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const durationMonths =
    Number(formData.durationMonths);

  const endDate =
    formData.startDate &&
    durationMonths > 0
      ? addMonths(
          formData.startDate,
          durationMonths
        )
      : "";

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      !formData.startDate ||
      !durationMonths ||
      durationMonths <= 0
    ) {
      return;
    }

    const now = new Date().toISOString();

    const warrantyData = {
      productId,
      provider: formData.provider.trim(),

      type: formData.type as
        | "manufacturer"
        | "seller"
        | "extended"
        | "other",

      startDate: formData.startDate,
      durationMonths,
      endDate,

      coverage: formData.coverage.trim(),
      exclusions: formData.exclusions.trim(),
      updatedAt: now,
    };

    if (isEditing && warranty?.id) {
      await db.warranties.update(
        warranty.id,
        warrantyData
      );
    } else {
      await db.warranties.add({
        ...warrantyData,
        createdAt: now,
      });
    }

    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
    >
      <div
        className="modal"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">
              Warranty
            </p>

            <h3>
              {isEditing
                ? "Edit warranty"
                : "Add warranty"}
            </h3>
          </div>

          <button
            className="close-button"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="provider">
              Warranty provider
            </label>

            <input
              id="provider"
              name="provider"
              type="text"
              placeholder="e.g. Apple"
              value={formData.provider}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="type">
              Warranty type
            </label>

            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleChange}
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
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="startDate">
                Start date
              </label>

              <input
                id="startDate"
                name="startDate"
                type="date"
                value={formData.startDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="durationMonths">
                Duration
              </label>

              <select
                id="durationMonths"
                name="durationMonths"
                value={formData.durationMonths}
                onChange={handleChange}
                required
              >
                <option value="">
                  Select duration
                </option>

                {durationOptions.map(
                  ({ months, label }) => (
                    <option
                      key={months}
                      value={months}
                    >
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {endDate && (
            <div className="calculated-date">
              <span>Warranty expires</span>

              <strong>{endDate}</strong>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="coverage">
              Coverage
            </label>

            <textarea
              id="coverage"
              name="coverage"
              placeholder="What does this warranty cover?"
              value={formData.coverage}
              onChange={handleChange}
              rows={3}
            />
          </div>

          <div className="form-group">
            <label htmlFor="exclusions">
              Exclusions
            </label>

            <textarea
              id="exclusions"
              name="exclusions"
              placeholder="What is not covered?"
              value={formData.exclusions}
              onChange={handleChange}
              rows={3}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
            >
              {isEditing
                ? "Save Changes"
                : "Add Warranty"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddWarrantyModal;