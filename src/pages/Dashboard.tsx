import { Link } from "react-router-dom";

import {
  useProducts,
  useWarranties,
} from "../db/hooks";

import { formatDate } from "../utils/date";

import {
  getWarrantyStatus,
  type WarrantyStatus,
} from "../utils/warranty";

const RECENT_PRODUCT_LIMIT = 3;

function Dashboard() {
  const products = useProducts();
  const warranties = useWarranties();

  /*
   * The hooks return undefined until the
   * database has answered. Waiting here stops
   * the empty state from flashing up for
   * people who do have products.
   */
  if (!products || !warranties) {
    return (
      <section className="page-section">
        <p>Loading your overview...</p>
      </section>
    );
  }

  const countByStatus = (
    status: WarrantyStatus
  ) =>
    warranties.filter(
      (warranty) =>
        getWarrantyStatus(
          warranty.endDate
        ) === status
    ).length;

  /* useProducts() returns newest first. */
  const recentProducts = products.slice(
    0,
    RECENT_PRODUCT_LIMIT
  );

  return (
    <div className="page-section">
      <section className="overview">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              Overview
            </p>

            <h3>Your warranty status</h3>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card green-card">
            <p>Products</p>

            <strong>
              {products.length}
            </strong>

            <span>Tracked products</span>
          </div>

          <div className="stat-card olive-card">
            <p>Active warranties</p>

            <strong>
              {countByStatus("active")}
            </strong>

            <span>
              More than 30 days left
            </span>
          </div>

          <div className="stat-card light-card">
            <p>Expiring soon</p>

            <strong>
              {countByStatus("expiring")}
            </strong>

            <span>Within 30 days</span>
          </div>

          <div className="stat-card dark-card">
            <p>Expired</p>

            <strong>
              {countByStatus("expired")}
            </strong>

            <span>No longer covered</span>
          </div>
        </div>
      </section>

      <section className="products-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              Products
            </p>

            <h3>Recent products</h3>
          </div>

          {products.length > 0 && (
            <Link
              to="/products"
              className="secondary-button link-button"
            >
              View all
            </Link>
          )}
        </div>

        {products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              +
            </div>

            <h4>
              Let's add your first product
            </h4>

            <p>
              Enter the details yourself or
              import a receipt. Your warranty
              dates will then show up here.
            </p>

            <Link
              to="/products"
              className="primary-button link-button"
            >
              Add or import a product
            </Link>
          </div>
        ) : (
          <div className="product-list">
            {recentProducts.map(
              (product) => (
                <article
                  className="product-card"
                  key={product.id}
                >
                  <Link
                    to={`/products/${product.id}`}
                    className="product-information"
                  >
                    <p className="product-brand">
                      {product.brand ||
                        "Unknown brand"}
                    </p>

                    <h4>{product.name}</h4>

                    <p className="product-model">
                      Model:{" "}
                      {product.model ||
                        "Not provided"}
                    </p>
                  </Link>

                  <div className="product-date">
                    <span>Purchased</span>

                    <strong>
                      {product.purchaseDate
                        ? formatDate(
                            product.purchaseDate
                          )
                        : "Not provided"}
                    </strong>
                  </div>
                </article>
              )
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
