// Import React and the hooks used to store data and load it when the page opens.
import React, { useEffect, useState } from "react";

// Display products returned by the existing commerce server.
function App() {
  // Keep the products so React can update the displayed list.
  const [products, setProducts] = useState([]);
  // Keep each product's reviews and any product-specific review read errors.
  const [reviewsByProductId, setReviewsByProductId] = useState({});
  const [reviewErrorsByProductId, setReviewErrorsByProductId] = useState({});

  // Keep the request status and error message so the user can see what happened.
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Request the current product list from the commerce server.
  function loadProducts() {
    // Show that the request is underway and clear an earlier read error.
    setLoading(true);
    setLoadError("");
    setReviewsByProductId({});
    setReviewErrorsByProductId({});

    // Remember whether the HTTP response reports success.
    let requestSucceeded = false;

    // Vite forwards /products to the existing Express server on port 3000.
    // fetch() sends the GET request and returns a Promise, as in client-get.mjs.
    fetch("/products", {
      // GET asks the server for data and does not send a request body.
      method: "GET",
    })
      .then((response) => {
        // .then() receives the HTTP response, including error statuses.
        console.log("GET /products status:", response.status);
        requestSucceeded = response.ok;

        // response.json() returns a Promise for the parsed JSON response.
        return response.json();
      })
      .then((data) => {
        // An HTTP error does not reject fetch(), so check the status ourselves.
        if (!requestSucceeded) {
          throw new Error(data.error || "Could not load products.");
        }

        // Show the products returned by Express.
        console.log("Products received:", data);

        // Store the returned array; React displays the updated products.
        setProducts(data);

        // Load reviews for each product using the existing GET /reviews route.
        return Promise.all(
          data.map((product) =>
            fetch(`/reviews?productId=${encodeURIComponent(product._id)}`, {
              method: "GET",
            })
              .then((response) =>
                response.json().then((reviews) => {
                  if (!response.ok) {
                    throw new Error(reviews.error || "Could not load reviews.");
                  }
                  return { productId: product._id, reviews };
                })
              )
              .catch((error) => {
                console.error(
                  `GET /reviews?productId=${product._id} request failed:`,
                  error.message
                );
                return { productId: product._id, error: error.message };
              })
          )
        );
      })
      .then((results) => {
        if (!results) {
          return;
        }

        const reviews = {};
        const errors = {};
        results.forEach((result) => {
          if (result.error) {
            errors[result.productId] = result.error;
          } else {
            reviews[result.productId] = result.reviews;
          }
        });
        setReviewsByProductId(reviews);
        setReviewErrorsByProductId(errors);
      })
      .catch((error) => {
        // .catch() handles a failed product request, parsing failure, or HTTP error.
        console.error("GET /products request failed:", error.message);
        setLoadError(error.message);
      })
      .finally(() => {
        // .finally() runs after success or failure and ends the loading message.
        console.log("GET /products request finished.");
        setLoading(false);
      });
  }

  // Run the first GET after React displays the component.
  useEffect(() => {
    loadProducts();
  }, []);

  // Make an empty list of JSX elements for the product display.
  const productItems = [];

  // Visit each product returned by the server.
  products.forEach((product) => {
    // Add each product and its reviews. React uses _id to identify the row.
    productItems.push(
      <li key={product._id}>
        <div>
          {product.name} — ${product.price}
        </div>
        <h3>Reviews</h3>
        {reviewErrorsByProductId[product._id] ? (
          <p role="alert">
            Could not load reviews: {reviewErrorsByProductId[product._id]}
          </p>
        ) : reviewsByProductId[product._id]?.length > 0 ? (
          <ul className="reviews-list">
            {reviewsByProductId[product._id].map((review) => (
              <li key={review._id}>
                <p>
                  <strong>Rating:</strong> {review.rating}/5
                </p>
                <p>{review.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No reviews yet.</p>
        )}
      </li>
    );
  });

  // JSX describes the products React will display.
  return (
    <main>
      <h1>Commerce Products</h1>

      <section>
        <h2>Products</h2>
        {/* Clicking this button requests the current products again. */}
        <button type="button" onClick={loadProducts} disabled={loading}>
          Refresh products
        </button>
        {/* Show the loading or error message before displaying the result. */}
        {loading && <p role="status">Loading products...</p>}
        {loadError && <p role="alert">Could not load products: {loadError}</p>}
        {!loading && !loadError && products.length === 0 && <p>No products found.</p>}
        {!loading && !loadError && products.length > 0 && (
          <ul className="product-list">
            {/* Insert the JSX items we built by visiting the products. */}
            {productItems}
          </ul>
        )}
      </section>
    </main>
  );
}

// Make App available to main.jsx so React can display it.
export default App;
